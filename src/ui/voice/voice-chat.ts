/*
 * Voices travel directly between players over WebRTC; the session only carries
 * the messages that set the connections up.
 */
import type { Session } from '../../game/net/session.ts'

type Signal =
  /** "My voice chat is on": `reply` answers another's hello. */
  | {
      kind: 'hello'
      reply: boolean
    }
  | { kind: 'bye' }
  | {
      kind: 'description'
      description: RTCSessionDescriptionInit
    }
  | {
      kind: 'candidate'
      candidate: RTCIceCandidateInit
    }

/** One voice being heard. */
export interface Speaker {
  hear(gain: number, pan: number): void
  /** Loudness of the voice, 0 to 100. */
  level(): number
  close(): void
}

export interface VoiceChatOptions {
  session: Pick<Session, 'id' | 'send' | 'receive'>
  /** The microphone as sent to the others. */
  stream: MediaStream
  createPeer: () => RTCPeerConnection
  createSpeaker: (stream: MediaStream) => Speaker
}

interface Peer {
  connection: RTCPeerConnection
  speaker: Speaker | null
  /** Signals of one peer are applied in the order they came. */
  queue: Promise<void>
  /** Starts since the last connection, so that a dead peer is not retried forever. */
  attempts: number
}

/** Waits before starting a connection again, so that both sides let go first. */
export const RETRY_MS = 2000
const MAX_ATTEMPTS = 4

export class VoiceChat {
  #peers = new Map<number, Peer>()
  #stop: () => void
  readonly options: VoiceChatOptions

  constructor(options: VoiceChatOptions) {
    this.options = options
    this.#stop = options.session.receive((message) => {
      if (message.type === 'peer-left') this.#drop(message.id)
      else if (message.type === 'signal') {
        this.#receive(message.from, message.data as Signal)
      }
    })
    // Lost by whoever has no voice chat yet: the one who turns it on later says it again.
    this.#send({ kind: 'hello', reply: false })
  }

  /** Sets how loud each voice is, from the ids of the players. */
  hear(
    heard: (id: number) => {
      gain: number
      pan: number
    },
  ) {
    for (const [id, { speaker }] of this.#peers) {
      const { gain, pan } = heard(id)
      speaker?.hear(gain, pan)
    }
  }

  /** The players heard speaking: above `threshold`, 0 to 100. */
  speaking(threshold: number): number[] {
    const ids: number[] = []

    for (const [id, { speaker }] of this.#peers) {
      const level = speaker?.level() ?? 0

      // Silence is never a voice, even with a threshold of 0.
      if (level > 0 && level >= threshold) ids.push(id)
    }

    return ids
  }

  dispose() {
    this.#send({ kind: 'bye' })
    this.#stop()

    for (const id of [...this.#peers.keys()]) this.#drop(id)
  }

  #send(signal: Signal, to?: number) {
    this.options.session.send({ type: 'signal', to, data: signal })
  }

  #receive(from: number, signal: Signal) {
    if (signal.kind === 'bye') return this.#drop(from)

    if (signal.kind === 'hello') {
      // Of two players, the one with the lower id makes the offer; a peer already
      // under way or connected is kept, whoever says hello again.
      if (this.options.session.id < from) {
        if (!this.#peers.has(from)) this.#offer(from)
      } else if (!signal.reply) this.#send({ kind: 'hello', reply: true }, from)

      return
    }

    // Only an offer opens a connection: anything else for a peer gone is late.
    const known = this.#peers.has(from)
    const opening = signal.kind === 'description' && signal.description.type === 'offer'

    if (!known && !opening) return

    const peer = this.#peers.get(from) ?? this.#connect(from)
    this.#chain(peer, async () => {
      const { connection } = peer

      if (signal.kind === 'candidate') {
        await connection.addIceCandidate(signal.candidate)
        return
      }

      await connection.setRemoteDescription(signal.description)
      if (signal.description.type === 'offer') await this.#describe(from, peer)
    })
  }

  #offer(id: number) {
    const peer = this.#peers.get(id) ?? this.#connect(id)
    peer.attempts++
    this.#chain(peer, () => this.#describe(id, peer))
  }

  /** Applies the local offer or answer and sends it. */
  async #describe(id: number, { connection }: Peer) {
    await connection.setLocalDescription()
    const { type, sdp } = connection.localDescription!
    this.#send(
      {
        kind: 'description',
        description: { type, sdp },
      },
      id,
    )
  }

  #chain(peer: Peer, step: () => Promise<void>) {
    peer.queue = peer.queue.then(step).catch((error: unknown) => {
      console.error('Voice connection', error)
      this.#retry(peer)
    })
  }

  /** Forgets a connection that failed, and has the lower id start it again. */
  #retry(peer: Peer) {
    const id = [...this.#peers].find(([, found]) => found === peer)?.[0]

    if (id === undefined || peer.attempts >= MAX_ATTEMPTS) return

    // The other side lets go too, and waits for the new start.
    this.#send({ kind: 'bye' }, id)
    this.#drop(id)
    setTimeout(() => {
      if (this.options.session.id < id) this.#offer(id)
      else this.#send({ kind: 'hello', reply: false }, id)
    }, RETRY_MS)
  }

  #connect(id: number) {
    const { stream, createPeer, createSpeaker } = this.options
    const connection = createPeer()
    const peer: Peer = { connection, speaker: null, queue: Promise.resolve(), attempts: 0 }

    for (const track of stream.getTracks()) connection.addTrack(track, stream)

    connection.onicecandidate = ({ candidate }) => {
      if (candidate && this.#peers.get(id) === peer) {
        this.#send({ kind: 'candidate', candidate: candidate.toJSON() }, id)
      }
    }
    connection.ontrack = ({ streams }) => {
      peer.speaker?.close()
      peer.speaker = createSpeaker(streams[0])
    }
    connection.onconnectionstatechange = () => {
      const { connectionState } = connection

      if (connectionState === 'connected') peer.attempts = 0
      else if (connectionState === 'failed') this.#retry(peer)
    }
    this.#peers.set(id, peer)
    return peer
  }

  #drop(id: number) {
    const peer = this.#peers.get(id)

    if (!peer) return

    this.#peers.delete(id)
    peer.connection.onconnectionstatechange = null
    peer.connection.onicecandidate = null
    peer.speaker?.close()
    peer.connection.close()
  }
}
