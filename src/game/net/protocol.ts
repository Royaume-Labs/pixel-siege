/* What travels on the socket, validated on both ends. */
import type { PlayerMessage } from './session.ts'

export const SESSION_ENDPOINT = '/api/session'
/** Players of one session, host included. */
export const MAX_PLAYERS = 12
export const MAX_MESSAGE_BYTES = 64 * 1024
export const MAX_CHAT_LENGTH = 200

/** Opens a connection: host a new session or join one. */
export type Hello = { type: 'host' } | { type: 'join'; code: string }

export type Welcome =
  | { type: 'welcome'; code: string; id: number }
  | { type: 'error'; reason: string }

function parseObject(text: string): Record<string, unknown> | null {
  try {
    const value: unknown = JSON.parse(text)
    return value !== null && typeof value === 'object'
      ? (value as Record<string, unknown>)
      : null
  } catch {
    return null
  }
}

export function parseHello(text: string): Hello | null {
  const value = parseObject(text)
  if (value?.type === 'host') return { type: 'host' }
  if (value?.type === 'join' && typeof value.code === 'string') {
    return { type: 'join', code: value.code }
  }
  return null
}

/** One line, without control characters. */
function chatText(text: string) {
  return text
    .replace(/\p{Cc}/gu, ' ')
    .trim()
    .slice(0, MAX_CHAT_LENGTH)
}

export function parsePlayerMessage(text: string): PlayerMessage | null {
  const value = parseObject(text)
  if (
    value?.type === 'start-run' &&
    typeof value.seed === 'string' &&
    typeof value.difficulty === 'string'
  ) {
    const { seed, difficulty } = value
    return { type: 'start-run', seed, difficulty }
  }
  if (
    (value?.type === 'snapshot' || value?.type === 'input') &&
    'data' in value
  ) {
    return { type: value.type, data: value.data }
  }
  if (value?.type === 'chat' && typeof value.text === 'string') {
    const text = chatText(value.text)
    return text ? { type: 'chat', text } : null
  }
  if (value?.type === 'signal' && 'data' in value) {
    const { to, data } = value
    if (to === undefined) return { type: 'signal', data }
    return typeof to === 'number' ? { type: 'signal', to, data } : null
  }
  return null
}
