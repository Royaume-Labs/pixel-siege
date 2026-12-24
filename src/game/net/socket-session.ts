/* Online play through the relay of `server/session-relay.ts`. */
import type { Hello, Welcome } from './protocol.ts'
import type { PlayerMessage, Session, SessionMessage } from './session.ts'

export class SocketSession implements Session {
  code: string | null = null
  id = 0
  #socket: WebSocket | null = null
  #listeners = new Set<(message: SessionMessage) => void>()
  readonly url: string

  /** @param url `ws://` or `wss://` address of the session endpoint. */
  constructor(url: string) {
    this.url = url
  }

  host() {
    return this.#connect({ type: 'host' })
  }

  async join(code: string) {
    await this.#connect({ type: 'join', code })
  }

  send(message: PlayerMessage) {
    if (this.code === null) throw new Error('Not in a session')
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
    socket?.close()
  }

  #connect(hello: Hello): Promise<string> {
    this.leave()
    const socket = new WebSocket(this.url)
    this.#socket = socket
    return new Promise((resolve, reject) => {
      socket.addEventListener('open', () => socket.send(JSON.stringify(hello)))
      socket.addEventListener('message', (event) => {
        if (socket !== this.#socket) return
        // The relay only forwards messages it has validated.
        const message = JSON.parse(String(event.data)) as
          SessionMessage | Welcome
        if (message.type === 'welcome') {
          this.code = message.code
          this.id = message.id
          resolve(message.code)
        } else if (message.type === 'error') {
          reject(new Error(message.reason))
          this.leave()
        } else {
          for (const listener of this.#listeners) listener(message)
        }
      })
      socket.addEventListener('close', () => {
        reject(new Error('Connection lost'))
        if (socket !== this.#socket) return
        this.#socket = null
        this.code = null
        for (const listener of this.#listeners) listener({ type: 'closed' })
      })
    })
  }
}
