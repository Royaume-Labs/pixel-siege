/*
 * Sessions over WebSocket. The host runs the simulation; the relay only
 * validates messages and forwards them between the players of a session.
 */
import { randomInt } from 'node:crypto'
import type { IncomingMessage } from 'node:http'
import type { Duplex } from 'node:stream'
import { WebSocketServer, type WebSocket } from 'ws'
import {
  MAX_MESSAGE_BYTES,
  MAX_PLAYERS,
  SESSION_ENDPOINT,
  parseHello,
  parsePlayerMessage,
} from '../src/game/net/protocol.ts'

const CODE_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const HOST_ID = 0
/** Chat lines a player may send within the window; the rest is dropped. */
const CHAT_BURST = 5
const CHAT_WINDOW_MS = 5000

interface Room {
  players: Map<number, WebSocket>
  nextId: number
}

/** The part of an HTTP(S) server that offers upgrades. */
interface UpgradeServer {
  on(
    event: 'upgrade',
    listener: (request: IncomingMessage, socket: Duplex, head: Buffer) => void,
  ): unknown
}

export function attachSessionRelay(
  server: UpgradeServer,
  allows: (request: IncomingMessage) => boolean = () => true,
) {
  const rooms = new Map<string, Room>()
  const sockets = new WebSocketServer({
    noServer: true,
    maxPayload: MAX_MESSAGE_BYTES,
  })

  const send = (socket: WebSocket, message: object) =>
    socket.send(JSON.stringify(message))

  const refuse = (socket: WebSocket, reason: string) => {
    console.error(`Session refused: ${reason}`)
    send(socket, { type: 'error', reason })
    socket.close()
  }

  const newCode = () => {
    let code: string
    do {
      code = Array.from(
        { length: 5 },
        () => CODE_LETTERS[randomInt(CODE_LETTERS.length)],
      ).join('')
    } while (rooms.has(code))
    return code
  }

  const enter = (socket: WebSocket, text: string) => {
    const hello = parseHello(text)
    if (!hello) return void refuse(socket, 'Malformed message')
    const code = hello.type === 'host' ? newCode() : hello.code.toUpperCase()
    if (hello.type === 'host') {
      rooms.set(code, { players: new Map(), nextId: HOST_ID })
    }
    const room = rooms.get(code)
    if (!room) return void refuse(socket, 'Unknown code')
    if (room.players.size >= MAX_PLAYERS) {
      return void refuse(socket, 'Session is full')
    }
    const id = room.nextId++
    send(socket, { type: 'welcome', code, id })
    for (const [other, peer] of room.players) {
      send(socket, { type: 'peer-joined', id: other })
      send(peer, { type: 'peer-joined', id })
    }
    room.players.set(id, socket)
    return { code, room, id }
  }

  const forward = (
    room: Room,
    id: number,
    text: string,
    chatTimes: number[],
  ) => {
    const message = parsePlayerMessage(text)
    const reject = () => console.error(`Message from player ${id} rejected`)
    if (!message) return reject()
    if (message.type === 'chat') {
      const now = Date.now()
      while (chatTimes.length && now - chatTimes[0] >= CHAT_WINDOW_MS) {
        chatTimes.shift()
      }
      if (chatTimes.length >= CHAT_BURST) return
      chatTimes.push(now)
      for (const peer of room.players.values()) {
        send(peer, { ...message, from: id })
      }
      return
    }
    if (message.type === 'signal') {
      for (const [other, peer] of room.players) {
        if (other === id) continue
        if (message.to !== undefined && other !== message.to) continue
        send(peer, { type: 'signal', from: id, data: message.data })
      }
      return
    }
    // Only a player sends inputs, and the host sends everything else.
    if ((message.type === 'input') === (id === HOST_ID)) return reject()
    if (message.type === 'input') {
      send(room.players.get(HOST_ID)!, { ...message, from: id })
      return
    }
    for (const [other, peer] of room.players) {
      if (message.type === 'start-run' || other !== HOST_ID) send(peer, message)
    }
  }

  sockets.on('connection', (socket: WebSocket) => {
    let seat: { code: string; room: Room; id: number } | undefined
    const chatTimes: number[] = []
    // An oversized or broken frame closes the socket; `close` cleans up.
    socket.on('error', (error) => console.error('Session socket', error))
    socket.on('message', (data) => {
      if (seat) forward(seat.room, seat.id, String(data), chatTimes)
      else seat = enter(socket, String(data))
    })
    socket.on('close', () => {
      if (!seat) return
      const { code, room, id } = seat
      if (!room.players.delete(id)) return
      for (const peer of room.players.values()) {
        send(peer, { type: 'peer-left', id })
      }
      // Without its host a session is over.
      if (id === HOST_ID) {
        rooms.delete(code)
        for (const peer of room.players.values()) peer.close()
        room.players.clear()
      }
    })
  })

  server.on('upgrade', (request, socket, head) => {
    // Other upgrades, such as Vite's reload socket, are left alone.
    const { pathname } = new URL(request.url ?? '/', 'http://localhost')
    if (pathname !== SESSION_ENDPOINT) return
    if (!allows(request)) {
      socket.end('HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\n')
      return
    }
    sockets.handleUpgrade(request, socket, head, (client) =>
      sockets.emit('connection', client, request),
    )
  })

  return {
    /** Sessions currently open. */
    get size() {
      return rooms.size
    },
  }
}
