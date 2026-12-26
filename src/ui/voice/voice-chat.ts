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
  | {
      kind: 'bye'
    }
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
}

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
      this.#drop(from)
      // Of two players, the one with the lower id makes the offer.
      if (this.options.session.id < from) this.#offer(from)
      else if (!signal.reply) this.#send({ kind: 'hello', reply: true }, from)
      return
    }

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
    const peer = this.#connect(id)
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
    })
  }

  #connect(id: number) {
    const { stream, createPeer, createSpeaker } = this.options
    const connection = createPeer()
    const peer: Peer = { connection, speaker: null, queue: Promise.resolve() }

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
    this.#peers.set(id, peer)
    return peer
  }

  #drop(id: number) {
    const peer = this.#peers.get(id)

    if (!peer) return

    this.#peers.delete(id)
    peer.speaker?.close()
    peer.connection.close()
  }
}
