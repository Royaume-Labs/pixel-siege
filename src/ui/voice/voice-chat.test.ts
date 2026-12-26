import { describe, expect, it, vi } from 'vitest'
import type { PlayerMessage, SessionMessage } from '../../game/net/session.ts'
import { VoiceChat } from './voice-chat.ts'

/** Sessions of one room, delivering signals as the relay does. */
function room() {
  const players: ((message: SessionMessage) => void)[] = []
  return (id: number) => ({
    id,
    send(message: PlayerMessage) {
      if (message.type !== 'signal') return

      players.forEach((deliver, other) => {
        if (other === id) return
        if (message.to !== undefined && message.to !== other) return

        deliver({ type: 'signal', from: id, data: message.data })
      })
    },
    receive(listener: (message: SessionMessage) => void) {
      players[id] = listener
      return () => {
        players[id] = () => {}
      }
    },
  })
}

function fakePeer() {
  const peer = {
    localDescription: null as RTCSessionDescriptionInit | null,
    remoteDescription: null as RTCSessionDescriptionInit | null,
    closed: false,
    addTrack() {},
    async setLocalDescription() {
      const type = peer.remoteDescription ? 'answer' : 'offer'
      peer.localDescription = { type, sdp: type }
    },
    async setRemoteDescription(description: RTCSessionDescriptionInit) {
      peer.remoteDescription = description
    },
    async addIceCandidate() {},
    close() {
      peer.closed = true
    },
  }
  return peer
}

function join(session: ReturnType<ReturnType<typeof room>>) {
  const peers: ReturnType<typeof fakePeer>[] = []
  const chat = new VoiceChat({
    session,
    stream: {
      getTracks: () => [],
    } as unknown as MediaStream,
    createPeer: () => {
      const peer = fakePeer()
      peers.push(peer)
      return peer as unknown as RTCPeerConnection
    },
    createSpeaker: vi.fn(),
  })
  return { chat, peers }
}

const settled = () => new Promise((resolve) => setTimeout(resolve))

describe('VoiceChat', () => {
  it.each([
    [0, 1],
    [1, 0],
  ])('connects once, whoever turns it on first (%i)', async (first, second) => {
    const session = room()
    const sessions = [
      session(0),
      session(1),
    ]
    const players = []
    players[first] = join(sessions[first])
    players[second] = join(sessions[second])
    await settled()
    const [low, high] = players
    expect(low.peers).toHaveLength(1)
    expect(high.peers).toHaveLength(1)
    expect(low.peers[0].remoteDescription?.type).toBe('answer')
    expect(high.peers[0].remoteDescription?.type).toBe('offer')
  })

  it('closes the connection of a player who turns it off', async () => {
    const session = room()
    const host = join(session(0))
    const guest = join(session(1))
    await settled()
    guest.chat.dispose()
    expect(host.peers[0].closed).toBe(true)
    expect(guest.peers[0].closed).toBe(true)
  })
})
