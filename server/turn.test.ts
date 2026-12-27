import { createHash } from 'node:crypto'
import { mkdtempSync, readdirSync, rmSync, statSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { webrtcConfig } from '../src/ui/voice/ice-servers.ts'
import { openGameStore } from './game-store.ts'
import { hostOf, TURN_PORT, turnCredentials, withShippedRelay, writeTurnUsers } from './turn.ts'

describe('the host of the game', () => {
  it('loses its scheme, its path and its port', () => {
    expect(hostOf('https://play.example.com/')).toBe('play.example.com')
    expect(hostOf('play.example.com:4173')).toBe('play.example.com')
    expect(hostOf('http://[2001:db8::1]:4173/game')).toBe('[2001:db8::1]')
    expect(hostOf('localhost')).toBe('localhost')
    expect(hostOf('')).toBe('')
  })
})

describe('the credentials of the shipped relay', () => {
  const store = openGameStore(':memory:')

  it('are drawn at the first start and kept', async () => {
    const first = await turnCredentials({}, store)

    expect(first.drawn).toBe(true)
    expect(first.username).toMatch(/^siege-[0-9a-f]{12}$/)
    expect(first.credentials.length).toBeGreaterThanOrEqual(24)
    expect(await turnCredentials({}, store)).toEqual({ ...first, drawn: false })
    await store.close()
  })

  it('are the variables when they are set', async () => {
    const other = openGameStore(':memory:')

    expect(await turnCredentials({ TURN_USERNAME: 'given', TURN_CREDENTIALS: 'secret' }, other)).toEqual({
      username: 'given',
      credentials: 'secret',
      drawn: false,
    })
    expect(await other.meta('turn-username')).toBeNull()
    await other.close()
  })
})

describe('the users of coturn', () => {
  let folder: string
  let path: string

  beforeEach(() => {
    folder = mkdtempSync(join(tmpdir(), 'pixel-siege-'))
    path = join(folder, 'turn-users.db')
  })

  afterEach(() => {
    rmSync(folder, { recursive: true })
  })

  it('hold the pair as one long-term credential', () => {
    writeTurnUsers(path, { username: 'siege-1', credentials: 'secret' })

    const database = new DatabaseSync(path, { readOnly: true })
    const users = database.prepare('SELECT * FROM turnusers_lt').all()
    const tables = (database.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all() as { name: string }[]).map(({ name }) => name)

    database.close()
    // coturn never keeps the password itself.
    expect(users).toEqual([{ realm: 'pixel-siege', name: 'siege-1', hmackey: createHash('md5').update('siege-1:pixel-siege:secret').digest('hex') }])
    expect(tables).toEqual(['turnusers_lt', 'turn_origin_to_realm', 'turn_realm_option', 'allowed_peer_ip', 'denied_peer_ip'])
  })

  it('are written once, until the pair changes', () => {
    writeTurnUsers(path, { username: 'siege-1', credentials: 'secret' })
    const written = statSync(path).mtimeMs

    writeTurnUsers(path, { username: 'siege-1', credentials: 'secret' })
    expect(statSync(path).mtimeMs).toBe(written)

    writeTurnUsers(path, { username: 'siege-1', credentials: 'changed' })
    const database = new DatabaseSync(path, { readOnly: true })

    expect(database.prepare('SELECT count(*) AS total FROM turnusers_lt').get()!.total).toBe(1)
    expect(database.prepare('SELECT hmackey FROM turnusers_lt').get()!.hmackey).toBe(createHash('md5').update('siege-1:pixel-siege:changed').digest('hex'))
    database.close()
    expect(readdirSync(folder)).toEqual(['turn-users.db'])
  })
})

describe('the servers the browsers are given', () => {
  const credentials = { username: 'siege-1', credentials: 'secret' }

  it('are the shipped relay, on the host of the game', () => {
    const env = withShippedRelay({}, credentials, 'play.example.com')

    expect(webrtcConfig(env)).toEqual({
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        {
          urls: [`turn:play.example.com:${TURN_PORT}?transport=udp`, `turn:play.example.com:${TURN_PORT}?transport=tcp`],
          username: 'siege-1',
          credential: 'secret',
        },
      ],
    })
  })

  it('stay STUN alone without a host', () => {
    expect(withShippedRelay({}, credentials, '')).toEqual({})
    expect(webrtcConfig(withShippedRelay({}, credentials, '')).iceServers).toHaveLength(1)
  })

  it('give way to another relay named in the environment', () => {
    const own = { TURN_URLS: 'turns:turn.example.com:5349', TURN_USERNAME: 'u', TURN_CREDENTIALS: 'p' }

    expect(withShippedRelay(own, credentials, 'play.example.com')).toBe(own)
    expect(withShippedRelay({ TURN_URLS: ' ' }, credentials, 'play.example.com')).not.toBe(own)
  })
})
