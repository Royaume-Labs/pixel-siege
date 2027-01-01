/*
 * The servers a browser asks to reach another one: STUN finds the public
 * address, TURN relays the voice when no direct way exists.
 */

/** Reachable from anywhere, and only tells a browser its own address. */
export const STUN_SERVER: RTCIceServer = { urls: "stun:stun.l.google.com:19302" }

export type Environment = Readonly<Record<string, string | undefined>>

/**
 * What `GET /api/webrtc` answers, from `TURN_URLS` (addresses, comma-separated),
 * `TURN_USERNAME` and `TURN_CREDENTIALS`. Only STUN when the TURN is not set.
 */
export const webrtcConfig = (env: Environment): { iceServers: RTCIceServer[] } => {
  const urls = (env.TURN_URLS ?? "")
    .split(",")
    .map((url) => url.trim())
    .filter(Boolean)

  if (!urls.length) return {
    iceServers: [STUN_SERVER],
  }

  return {
    iceServers: [
      STUN_SERVER,
      { urls, ...(env.TURN_USERNAME ? { username: env.TURN_USERNAME } : {}), ...(env.TURN_CREDENTIALS ? { credential: env.TURN_CREDENTIALS } : {}) },
    ],
  }
}

/** A server entry says at least one address. */
const withUrls = (server: unknown): server is RTCIceServer => {
  const { urls } = (server ?? {}) as Partial<RTCIceServer>

  return !!urls && (Array.isArray(urls) ? urls.length > 0 : true)
}

/** The list to create a peer connection with: the server's, or STUN alone. */
export const iceServersFrom = (answer: unknown): RTCIceServer[] => {
  const servers = (answer as { iceServers?: unknown } | null)?.iceServers

  const kept = Array.isArray(servers) ? servers.filter(withUrls) : []

  return kept.length ? kept : [STUN_SERVER]
}
