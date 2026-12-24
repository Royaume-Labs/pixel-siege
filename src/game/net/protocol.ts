/* What travels on the socket, validated on both ends. */
import type { PlayerMessage } from './session.ts'

export const SESSION_ENDPOINT = '/api/session'
/** Players of one session, host included. */
export const MAX_PLAYERS = 4
export const MAX_MESSAGE_BYTES = 64 * 1024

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
  return null
}
