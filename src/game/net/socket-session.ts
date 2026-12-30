/* Online play through the relay of `server/session-relay.ts`. */
import type { SkinLoadout } from "@/game/data/skins"
import type { Hello, Welcome } from "@/game/net/protocol"
import type { PlayerMessage, Session, SessionMessage } from "@/game/net/session"

export class SocketSession implements Session {
  code: string | null = null
  id = 0
  isHost = false
  #checkpoint: unknown
  #underway = false
  #skins = new Map<number, SkinLoadout>()
  #names = new Map<number, string>()
  #player: string | undefined
  #socket: WebSocket | null = null
  #listeners = new Set<(message: SessionMessage) => void>()
  readonly url: string

  /** @param url `ws://` or `wss://` address of the session endpoint. */
  constructor(url: string, player?: string) {
    this.url = url
    this.#player = player
  }

  skinsOf(seat: number) {
    return this.#skins.get(seat) ?? {}
  }

  nameOf(seat: number) {
    return this.#names.get(seat) || null
  }

  takeUnderway() {
    const underway = this.#underway
    this.#underway = false
    return underway
  }

  takeCheckpoint() {
    const checkpoint = this.#checkpoint
    this.#checkpoint = undefined
    return checkpoint
  }

  host(open = false) {
    return this.#connect({ type: "host", player: this.#player, public: open })
  }

  async join(code: string) {
    await this.#connect({ type: "join", code, player: this.#player })
  }

  send(message: PlayerMessage) {
    if (this.code === null) throw new Error("Not in a session")

    this.#socket!.send(JSON.stringify(message))
  }

  receive(listener: (message: SessionMessage) => void) {
    this.#listeners.add(listener)
    return () => {
      this.#listeners.delete(listener)
    }
  }

  leave() {
    const socket = this.#socket
    this.#socket = null
    this.code = null
    this.#skins.clear()
    this.#names.clear()
    socket?.close()
  }

  #connect(hello: Hello): Promise<string> {
    this.leave()
    const socket = new WebSocket(this.url)
    this.#socket = socket
    return new Promise((resolve, reject) => {
      socket.addEventListener("open", () => socket.send(JSON.stringify(hello)))
      socket.addEventListener("message", (event) => {
        if (socket !== this.#socket) return
        // The relay only forwards messages it has validated.
        const message = JSON.parse(String(event.data)) as
          | SessionMessage
          | Welcome
          | {
              type: "peer-skins"
              id: number
              skins: SkinLoadout
            }

        if (message.type === "peer-skins") {
          this.#skins.set(message.id, message.skins)
        } else if (message.type === "welcome") {
          this.code = message.code
          this.id = message.id
          this.isHost = message.host
          this.#underway = message.underway
          this.#checkpoint = message.checkpoint ?? undefined
          resolve(message.code)
        } else if (message.type === "error") {
          reject(new Error(message.reason))
          this.leave()
        } else {
          if (message.type === "promoted") {
            this.isHost = true
            const { checkpoint, ...promoted } = message as typeof message & { checkpoint?: unknown }
            this.#checkpoint = checkpoint ?? undefined

            for (const listener of this.#listeners) listener(promoted)

            return
          }

          // The names of the seats come and go with them.
          if (message.type === "peer-joined") this.#names.set(message.id, message.name ?? "")
          else if (message.type === "peer-left") this.#names.delete(message.id)

          for (const listener of this.#listeners) listener(message)
        }
      })
      socket.addEventListener("close", () => {
        reject(new Error("Connection lost"))

        if (socket !== this.#socket) return

        this.#socket = null
        this.code = null

        for (const listener of this.#listeners) listener({ type: "closed" })
      })
    })
  }
}
