/*
 * Discord sign-in, required to play once configured.
 * `GET /api/auth/login` sends the player to Discord, `/api/auth/callback`
 * brings them back with a session cookie and `/api/auth/me` tells the client
 * who they are. The Discord id is the player's ROY account.
 */
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import type { IncomingMessage, ServerResponse } from 'node:http'

const AUTHORIZE_URL = 'https://discord.com/oauth2/authorize'
const API_URL = 'https://discord.com/api/v10'
const CDN_URL = 'https://cdn.discordapp.com'
const CALLBACK_PATH = '/api/auth/callback'
const SESSION_COOKIE = 'pixel_siege_session'
const STATE_COOKIE = 'pixel_siege_state'
const SESSION_SECONDS = 7 * 24 * 60 * 60
const STATE_SECONDS = 10 * 60

export interface DiscordConfig {
  clientId: string
  clientSecret: string
  /** Where players reach the game, without a trailing slash. */
  publicUrl: string
}

export interface DiscordUser {
  /** Discord snowflake. */
  id: string
  name: string
  /** Small on purpose: the interface shows it as pixel art. */
  avatarUrl: string
}

const AVATAR_PIXELS = 32

function avatarUrl(id: string, hash: string | null | undefined) {
  if (hash) {
    return `${CDN_URL}/avatars/${id}/${hash}.png?size=${AVATAR_PIXELS}`
  }
  // Discord's own choice of default picture.
  const index = Number((BigInt(id) >> 22n) % 6n)
  return `${CDN_URL}/embed/avatars/${index}.png?size=${AVATAR_PIXELS}`
}

/** @returns `null` when sign-in is not configured: the game is then open. */
export function discordConfig(
  env: Record<string, string | undefined>,
): DiscordConfig | null {
  const clientId = env.DISCORD_CLIENT_ID
  const clientSecret = env.DISCORD_CLIENT_SECRET
  const publicUrl = env.PUBLIC_URL?.replace(/\/+$/, '')
  if (!clientId && !clientSecret) return null
  // Half a configuration must not leave the game open by mistake.
  if (!clientId || !clientSecret || !publicUrl) {
    throw new Error(
      'Discord sign-in needs DISCORD_CLIENT_ID, DISCORD_CLIENT_SECRET and PUBLIC_URL',
    )
  }
  return { clientId, clientSecret, publicUrl }
}

function cookie(request: IncomingMessage, name: string) {
  for (const part of request.headers.cookie?.split(';') ?? []) {
    const [key, ...value] = part.trim().split('=')
    if (key === name) return value.join('=')
  }
  return undefined
}

export function createDiscordAuth(
  config: DiscordConfig | null,
  secret: string,
  { fetch: send = fetch, now = Date.now } = {},
) {
  const sign = (payload: string) =>
    createHmac('sha256', secret)
      .update(`discord-session:${payload}`)
      .digest('base64url')

  const setCookie = (name: string, value: string, maxAge: number) =>
    `${name}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}` +
    (config?.publicUrl.startsWith('https:') ? '; Secure' : '')

  /** @returns The member signed in with this request, if any. */
  const userOf = (request: IncomingMessage): DiscordUser | null => {
    const [payload, signature] = (cookie(request, SESSION_COOKIE) ?? '').split(
      '.',
    )
    if (!payload || !signature) return null
    const expected = Buffer.from(sign(payload))
    const given = Buffer.from(signature)
    if (given.length !== expected.length) return null
    if (!timingSafeEqual(given, expected)) return null
    // Signed by this server: the content can be trusted.
    const { expires, ...user } = JSON.parse(
      Buffer.from(payload, 'base64url').toString(),
    ) as DiscordUser & { expires: number }
    return expires > now() ? user : null
  }

  const allows = (request: IncomingMessage) =>
    !config || userOf(request) !== null

  async function member(
    { clientId, clientSecret, publicUrl }: DiscordConfig,
    code: string,
  ): Promise<DiscordUser> {
    const token = await send(`${API_URL}/oauth2/token`, {
      method: 'POST',
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: 'authorization_code',
        code,
        redirect_uri: publicUrl + CALLBACK_PATH,
      }),
    })
    if (!token.ok) throw new Error(`Discord token refused: ${token.status}`)
    const { access_token } = (await token.json()) as { access_token: string }
    const me = await send(`${API_URL}/users/@me`, {
      headers: { Authorization: `Bearer ${access_token}` },
    })
    if (!me.ok) throw new Error(`Discord profile refused: ${me.status}`)
    const user = (await me.json()) as {
      id: string
      username: string
      global_name?: string | null
      avatar?: string | null
    }
    return {
      id: user.id,
      name: user.global_name || user.username,
      avatarUrl: avatarUrl(user.id, user.avatar),
    }
  }

  const redirect = (
    response: ServerResponse,
    location: string,
    cookies: string[],
  ) => {
    response
      .writeHead(302, {
        Location: location,
        'Set-Cookie': cookies,
        'Cache-Control': 'no-store',
      })
      .end()
  }

  async function finishSignIn(
    settings: DiscordConfig,
    request: IncomingMessage,
    response: ServerResponse,
    query: URLSearchParams,
  ) {
    const state = cookie(request, STATE_COOKIE)
    const code = query.get('code')
    const forgetState = setCookie(STATE_COOKIE, '', 0)
    const fail = () =>
      redirect(response, `${settings.publicUrl}/?login=failed`, [forgetState])
    // The state ties the answer to the browser that asked.
    if (!code || !state || query.get('state') !== state) return fail()
    try {
      const user = await member(settings, code)
      const expires = now() + SESSION_SECONDS * 1000
      const payload = Buffer.from(
        JSON.stringify({ ...user, expires }),
      ).toString('base64url')
      redirect(response, `${settings.publicUrl}/`, [
        forgetState,
        setCookie(
          SESSION_COOKIE,
          `${payload}.${sign(payload)}`,
          SESSION_SECONDS,
        ),
      ])
    } catch (error) {
      console.error('Discord sign-in failed', error)
      fail()
    }
  }

  /**
   * Answers the sign-in routes, and refuses the rest of the API without a
   * session. @returns True when the request has been answered.
   */
  const handle = (request: IncomingMessage, response: ServerResponse) => {
    const url = new URL(request.url ?? '/', 'http://localhost')
    const { pathname } = url
    if (pathname === '/api/auth/me') {
      response
        .writeHead(200, {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-store',
        })
        .end(
          JSON.stringify({ required: config !== null, user: userOf(request) }),
        )
      return true
    }
    if (config && pathname === '/api/auth/login') {
      const state = randomBytes(16).toString('hex')
      const query = new URLSearchParams({
        client_id: config.clientId,
        response_type: 'code',
        scope: 'identify',
        redirect_uri: config.publicUrl + CALLBACK_PATH,
        state,
      })
      redirect(response, `${AUTHORIZE_URL}?${query}`, [
        setCookie(STATE_COOKIE, state, STATE_SECONDS),
      ])
      return true
    }
    if (config && pathname === CALLBACK_PATH) {
      void finishSignIn(config, request, response, url.searchParams)
      return true
    }
    if (pathname.startsWith('/api/') && !allows(request)) {
      response.writeHead(401).end()
      return true
    }
    return false
  }

  return { handle, allows, userOf }
}
