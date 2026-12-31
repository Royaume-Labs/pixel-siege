/*
 * The gateway connection of the bot: it shows its presence — « Ne pas
 * déranger » — and carries the commands when the server has no public
 * interactions endpoint. It reads no guild event.
 */
import { WebSocket } from "ws"

const GATEWAY_URL = "wss://gateway.discord.gg/?v=10&encoding=json"
const RETRY_MS = 5_000
const MAX_RETRY_MS = 60_000
/** The close code Discord uses when the token is refused. */
const INVALID_SESSION_TOKEN = 4004

interface GatewayPayload {
  op: number
  d?: unknown
  s?: number | null
  t?: string | null
}

export type DiscordStatus = "online" | "idle" | "dnd" | "invisible"

export interface DiscordGateway {
  stop(): void
}

export const createDiscordGateway = (
  token: string | undefined,
  {
    url = GATEWAY_URL,
    status = "dnd",
    retryMs = RETRY_MS,
    onInteraction,
  }: {
    url?: string
    status?: DiscordStatus
    retryMs?: number
    onInteraction?: (interaction: unknown) => Promise<void> | void
  } = {},
): DiscordGateway | null => {
  if (!token) return null

  let socket: WebSocket | null = null
  let heartbeat: ReturnType<typeof setInterval> | null = null
  let retry: ReturnType<typeof setTimeout> | null = null
  let sequence: number | null = null
  let stopped = false
  let delay = retryMs

  const presence = () => ({
    since: 0,
    activities: [],
    status,
    afk: false,
  })

  const send = (payload: object) => {
    if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify(payload))
  }

  const clearTimers = () => {
    if (heartbeat) clearInterval(heartbeat)
    if (retry) clearTimeout(retry)
    heartbeat = null
    retry = null
  }

  const dispatch = (payload: GatewayPayload) => {
    if (payload.op !== 0) return

    if (payload.t === "READY") {
      delay = retryMs
      send({ op: 3, d: presence() })
      console.log(`Discord presence set to ${status}`)
    } else if (payload.t === "INTERACTION_CREATE" && onInteraction) {
      void Promise.resolve(onInteraction(payload.d)).catch((error: unknown) => console.error("The interaction cannot be answered", error))
    }
  }

  const onMessage = (raw: unknown) => {
    let payload: GatewayPayload

    try {
      payload = JSON.parse(String(raw)) as GatewayPayload
    } catch {
      return
    }

    if (typeof payload.s === "number") sequence = payload.s

    if (payload.op === 10) {
      const { heartbeat_interval: interval } = payload.d as { heartbeat_interval: number }

      heartbeat = setInterval(() => send({ op: 1, d: sequence }), interval)
      send({
        op: 2,
        d: {
          token,
          // No guild events are needed: only the bot's own presence and its commands.
          intents: 0,
          properties: { os: "browser", browser: "pixel-siege", device: "pixel-siege" },
          presence: presence(),
        },
      })
    } else if (payload.op === 1) {
      send({ op: 1, d: sequence })
    } else if (payload.op === 7 || payload.op === 9) {
      socket?.close()
    } else {
      dispatch(payload)
    }
  }

  const connect = () => {
    if (stopped) return

    const current = new WebSocket(url)

    socket = current
    current.on("message", onMessage)
    // A dropped connection always closes too: reconnecting happens there.
    current.on("error", () => {})
    current.on("close", (code) => {
      if (socket !== current) return

      socket = null
      if (heartbeat) clearInterval(heartbeat)
      heartbeat = null

      if (stopped) return

      if (code === INVALID_SESSION_TOKEN) {
        stopped = true
        console.error("The Discord gateway refused the token")
        return
      }

      retry = setTimeout(connect, delay)
      delay = Math.min(delay * 2, MAX_RETRY_MS)
    })
  }

  connect()

  return {
    stop() {
      stopped = true
      clearTimers()
      const current = socket

      socket = null
      current?.close()
    },
  }
}
