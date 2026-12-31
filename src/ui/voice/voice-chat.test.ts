import { describe, expect, it, vi } from "vitest"
import type { PlayerMessage, SessionMessage } from "@/game/net/session"
import { RETRY_MS, VoiceChat } from "@/ui/voice/voice-chat"

/** Sessions of one room, delivering signals as the relay does. */
const room = (late = false) => {
  const players: ((message: SessionMessage) => void)[] = []
  const deliver = (to: number, message: SessionMessage) => {
    // Late: every message waits, as over a network where two hellos cross.
    if (late) setTimeout(() => players[to]?.(message))
    else players[to]?.(message)
  }
  return (id: number) => ({
    id,
    send(message: PlayerMessage) {
      if (message.type !== "signal") return

      players.forEach((_, other) => {
        if (other === id) return
        if (message.to !== undefined && message.to !== other) return

        deliver(other, { type: "signal", from: id, data: message.data })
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

const fakePeer = () => {
  const peer = {
    localDescription: null as RTCSessionDescriptionInit | null,
    remoteDescription: null as RTCSessionDescriptionInit | null,
    closed: false,
    addTrack() {},
    async setLocalDescription() {
      const type = peer.remoteDescription ? "answer" : "offer"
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

const join = (session: ReturnType<ReturnType<typeof room>>, refuseFirstOffer = false) => {
  const peers: ReturnType<typeof fakePeer>[] = []
  const chat = new VoiceChat({
    session,
    stream: {
      getTracks: () => [],
    } as unknown as MediaStream,
    createPeer: () => {
      const peer = fakePeer()
      const accept = peer.setRemoteDescription

      if (refuseFirstOffer && !peers.length) {
        peer.setRemoteDescription = async (description: RTCSessionDescriptionInit) => {
          if (description.type === "offer") throw new Error("Refused")

          return accept(description)
        }
      }

      peers.push(peer)
      return peer as unknown as RTCPeerConnection
    },
    createSpeaker: vi.fn(),
  })
  return { chat, peers }
}

const settled = () => new Promise((resolve) => setTimeout(resolve))

describe("VoiceChat", () => {
  it.each([
    [0, 1],
    [1, 0],
  ])("connects once, whoever turns it on first (%i)", async (first, second) => {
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
    expect(low.peers[0].remoteDescription?.type).toBe("answer")
    expect(high.peers[0].remoteDescription?.type).toBe("offer")
  })

  it("keeps one connection when two hellos cross", async () => {
    const session = room(true)
    const low = join(session(0))
    const high = join(session(1))

    for (let tick = 0; tick < 6; tick++) await settled()

    expect(low.peers).toHaveLength(1)
    expect(high.peers).toHaveLength(1)
    expect(low.peers[0].closed).toBe(false)
    expect(low.peers[0].remoteDescription?.type).toBe("answer")
    expect(high.peers[0].remoteDescription?.type).toBe("offer")
  })

  it("ignores an answer nobody asked for", async () => {
    const session = room()
    const player = join(session(0))
    session(1).send({
      type: "signal",
      to: 0,
      data: {
        kind: "description",
        description: { type: "answer", sdp: "late" },
      },
    })
    await settled()
    expect(player.peers).toHaveLength(0)
  })

  it("starts the connection again when an offer is refused", async () => {
    vi.useFakeTimers()

    try {
      const session = room()
      const low = join(session(0))
      const high = join(session(1), true)
      await vi.advanceTimersByTimeAsync(RETRY_MS * 2 + 10)

      expect(high.peers).toHaveLength(2)
      expect(high.peers[0].closed).toBe(true)
      expect(high.peers[1].remoteDescription?.type).toBe("offer")
      expect(low.peers.at(-1)?.remoteDescription?.type).toBe("answer")
    } finally {
      vi.useRealTimers()
    }
  })

  it("closes the connection of a player who turns it off", async () => {
    const session = room()
    const host = join(session(0))
    const guest = join(session(1))
    await settled()
    guest.chat.dispose()
    expect(host.peers[0].closed).toBe(true)
    expect(guest.peers[0].closed).toBe(true)
  })
})
