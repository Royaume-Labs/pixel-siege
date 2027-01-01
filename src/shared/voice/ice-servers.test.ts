import { describe, expect, it } from "vitest"
import { iceServersFrom, STUN_SERVER, webrtcConfig } from "@/shared/voice/ice-servers"

describe("webrtcConfig", () => {
  it("only names STUN without a TURN", () => {
    expect(webrtcConfig({})).toEqual({
      iceServers: [STUN_SERVER],
    })
  })

  it("names the TURN servers with their credentials", () => {
    const { iceServers } = webrtcConfig({
      TURN_URLS: "turn:turn.example.com:3478?transport=udp, turns:turn.example.com:5349",
      TURN_USERNAME: "pixel",
      TURN_CREDENTIALS: "siege",
    })

    expect(iceServers).toHaveLength(2)
    expect(iceServers[1]).toEqual({
      urls: ["turn:turn.example.com:3478?transport=udp", "turns:turn.example.com:5349"],
      username: "pixel",
      credential: "siege",
    })
  })

  it("answers the JSON the browser reads", () => {
    const answer = JSON.parse(JSON.stringify(webrtcConfig({ TURN_URLS: "turn:relay.example.com" }))) as ReturnType<typeof webrtcConfig>

    expect(iceServersFrom(answer)).toEqual([
      { urls: "stun:stun.l.google.com:19302" },
      {
        urls: ["turn:relay.example.com"],
      },
    ])
  })
})

describe("iceServersFrom", () => {
  it("falls back to STUN on an empty or broken answer", () => {
    expect(
      iceServersFrom({
        iceServers: [],
      }),
    ).toEqual([STUN_SERVER])
    expect(iceServersFrom(null)).toEqual([STUN_SERVER])
    expect(
      iceServersFrom({
        iceServers: [{ username: "x" }],
      }),
    ).toEqual([STUN_SERVER])
  })
})
