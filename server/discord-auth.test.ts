import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { SESSION_ENDPOINT } from '../src/game/net/protocol.ts'
import { createDiscordAuth, discordConfig } from './discord-auth.ts'
import { attachSessionRelay } from './session-relay.ts'

const env = {
  DISCORD_CLIENT_ID: 'client',
  DISCORD_CLIENT_SECRET: 'hush',
  PUBLIC_URL: 'https://play.test/',
}

let now = 0
const discord = vi.fn(async (url: string | URL | Request) =>
  Response.json(
    String(url).endsWith('/token')
      ? { access_token: 'token' }
      : { id: '42', username: 'gael', global_name: 'Gaël', avatar: 'abc' },
  ),
)
const auth = createDiscordAuth(discordConfig(env), 'key', {
  fetch: discord as typeof fetch,
  now: () => now,
})

let server: Server
let url: string

beforeAll(async () => {
  server = createServer((request, response) => {
    if (!auth.handle(request, response)) response.end('game')
  })
  attachSessionRelay(server, auth.allows)
  await new Promise<void>((resolve) => server.listen(0, resolve))
  url = `http://localhost:${(server.address() as AddressInfo).port}`
})

afterAll(() => {
  server.close()
})

const get = (path: string, cookie = '') =>
  fetch(url + path, { redirect: 'manual', headers: { cookie } })

const cookieOf = (response: Response, name: string) =>
  response.headers
    .getSetCookie()
    .find((cookie) => cookie.startsWith(`${name}=`))!
    .split(';')[0]

async function signIn() {
  const login = await get('/api/auth/login')
  const state = cookieOf(login, 'pixel_siege_state')
  const to = new URL(login.headers.get('location')!)
  const back = await get(
    `/api/auth/callback?code=abc&state=${to.searchParams.get('state')}`,
    state,
  )
  return { to, back }
}

describe('discord sign-in', () => {
  it('is off without settings and refuses half of them', () => {
    expect(discordConfig({})).toBeNull()
    expect(() => discordConfig({ DISCORD_CLIENT_ID: 'client' })).toThrow()
  })

  it('refuses the API and the sessions until signed in', async () => {
    expect((await get('/api/map?seed=A')).status).toBe(401)
    expect((await get('/api/games')).status).toBe(401)
    expect((await get('/')).status).toBe(200)
    const socket = new WebSocket(url.replace('http', 'ws') + SESSION_ENDPOINT)
    await new Promise((resolve) => socket.addEventListener('error', resolve))
  })

  it('signs a member in for seven days', async () => {
    const { to, back } = await signIn()
    expect(to.searchParams.get('redirect_uri')).toBe(
      'https://play.test/api/auth/callback',
    )
    expect(to.searchParams.get('scope')).toBe('identify')
    expect(back.headers.get('location')).toBe('https://play.test/')

    const session = cookieOf(back, 'pixel_siege_session')
    expect(await (await get('/api/auth/me', session)).json()).toEqual({
      required: true,
      user: {
        id: '42',
        name: 'Gaël',
        avatarUrl: 'https://cdn.discordapp.com/avatars/42/abc.png?size=32',
      },
    })
    expect((await get('/api/games', session)).status).toBe(200)
    expect((await get('/api/games', `${session}x`)).status).toBe(401)

    now += 8 * 24 * 60 * 60 * 1000
    expect((await get('/api/games', session)).status).toBe(401)
  })

  it('refuses an answer this browser did not ask for', async () => {
    discord.mockClear()
    const back = await get('/api/auth/callback?code=abc&state=forged')
    expect(back.headers.get('location')).toBe('https://play.test/?login=failed')
    expect(discord).not.toHaveBeenCalled()
  })
})
