import { createHash } from 'node:crypto'
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { webrtcConfig } from '../src/ui/voice/ice-servers.ts'
import { TEST_DATABASE_URL, testStore } from './test-store.ts'
import { hostOf, TURN_PORT, TURN_REALM, turnCredentials, withShippedRelay, writeTurnUsers } from './turn.ts'

const testing = testStore('turn')

describe('the host of the game', () => {
  it('loses its scheme, its path and its port', () => {
    expect(hostOf('https://play.example.com/')).toBe('play.example.com')
    expect(hostOf('play.example.com:4173')).toBe('play.example.com')
    expect(hostOf('http://[2001:db8::1]:4173/game')).toBe('[2001:db8::1]')
    expect(hostOf('localhost')).toBe('localhost')
    expect(hostOf('')).toBe('')
  })
})

describe.skipIf(!TEST_DATABASE_URL)('the credentials of the shipped relay', () => {
  it('are drawn at the first start and kept', async () => {
    const store = await testing.open()

    const first = await turnCredentials({}, store)

    expect(first.drawn).toBe(true)
    expect(first.username).toMatch(/^siege-[0-9a-f]{12}$/)
    expect(first.credentials.length).toBeGreaterThanOrEqual(24)
    expect(await turnCredentials({}, store)).toEqual({ ...first, drawn: false })
    await store.close()
  })

  it('are the variables when they are set', async () => {
    const other = await testing.open()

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
    path = join(folder, 'turnserver.conf')
  })

  afterEach(() => {
    rmSync(folder, { recursive: true })
  })

  /** The configuration of the pair, with the key of its credentials. */
  const config = (credentials: string) =>
    `realm=${TURN_REALM}\nuser=siege-1:0x${createHash('md5').update(`siege-1:${TURN_REALM}:${credentials}`).digest('hex')}\n`

  it('hold the pair as one long-term credential', () => {
    writeTurnUsers(path, { username: 'siege-1', credentials: 'secret' })

    // coturn never keeps the password itself.
    expect(readFileSync(path, 'utf8')).toBe(config('secret'))
    expect(readdirSync(folder)).toEqual(['turnserver.conf'])
  })

  it('are written once, until the pair changes', () => {
    writeTurnUsers(path, { username: 'siege-1', credentials: 'secret' })
    const written = statSync(path).mtimeMs

    writeTurnUsers(path, { username: 'siege-1', credentials: 'secret' })
    expect(statSync(path).mtimeMs).toBe(written)

    writeTurnUsers(path, { username: 'siege-1', credentials: 'changed' })
    expect(readFileSync(path, 'utf8')).toBe(config('changed'))
    expect(readdirSync(folder)).toEqual(['turnserver.conf'])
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
