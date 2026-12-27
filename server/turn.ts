/*
 * The voice relay shipped with the game: coturn, run by the compose file
 * beside the server. The server draws a pair of credentials at its first
 * start, keeps it in the store and writes it where coturn reads its users:
 * nothing is to be configured. `TURN_URLS`, `TURN_USERNAME` and
 * `TURN_CREDENTIALS` name another relay instead.
 */
import { createHash, randomBytes } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import type { Environment } from '../src/ui/voice/ice-servers.ts'
import type { GameStore } from './game-store.ts'

/** The realm of the shipped relay: the key of a user is drawn from it. */
export const TURN_REALM = 'pixel-siege'
/** Where coturn listens, UDP and TCP: the ports the compose file publishes. */
export const TURN_PORT = 3478
/** The users of coturn, in the folder of the store: it reads them at each request. */
export const TURN_USERS_FILE = 'turn-users.db'
/** The keys of the pair in the store, `null` until drawn or given. */
const USERNAME = 'turn-username'
const CREDENTIALS = 'turn-credentials'

/** coturn asks its database for these tables at start, then reads them again and again. */
const TURN_SCHEMA = `
CREATE TABLE IF NOT EXISTS turnusers_lt (realm varchar(127) default '', name varchar(512), hmackey char(128), PRIMARY KEY (realm, name));
CREATE TABLE IF NOT EXISTS turn_origin_to_realm (origin varchar(127), realm varchar(127), PRIMARY KEY (origin));
CREATE TABLE IF NOT EXISTS turn_realm_option (realm varchar(127) default '', opt varchar(32), value varchar(128), PRIMARY KEY (realm, opt));
CREATE TABLE IF NOT EXISTS allowed_peer_ip (realm varchar(127) default '', ip_range varchar(256), PRIMARY KEY (realm, ip_range));
CREATE TABLE IF NOT EXISTS denied_peer_ip (realm varchar(127) default '', ip_range varchar(256), PRIMARY KEY (realm, ip_range));
`

export interface TurnPair {
  username: string
  credentials: string
}

export interface TurnCredentials extends TurnPair {
  /** True when this start drew the pair: a relay outside the compose file needs it from here. */
  drawn: boolean
}

/** The host of an address: no scheme, no path, no port. */
export function hostOf(address: string): string {
  const host = address
    .trim()
    .replace(/^[a-z][a-z0-9+.-]*:\/\//i, '')
    .split(/[/?#]/, 1)[0]!

  return host.startsWith('[') ? host.slice(0, host.indexOf(']') + 1) : host.replace(/:\d+$/, '')
}

/**
 * The pair the relay and the browsers share: the variables when set, else the
 * one drawn at the first start and kept in the store. Whoever comes first
 * decides, should two servers start together.
 */
export async function turnCredentials(env: Environment, store: GameStore): Promise<TurnCredentials> {
  const [known, knownPassword] = await Promise.all([
    store.meta(USERNAME),
    store.meta(CREDENTIALS),
  ])

  const [username, credentials] = await Promise.all([
    env.TURN_USERNAME || store.remember(USERNAME, `siege-${randomBytes(6).toString('hex')}`),
    env.TURN_CREDENTIALS || store.remember(CREDENTIALS, randomBytes(24).toString('base64url')),
  ])

  return {
    username,
    credentials,
    drawn: known === null && knownPassword === null && !env.TURN_USERNAME && !env.TURN_CREDENTIALS,
  }
}

/** The key coturn keeps for a long-term credential: it never stores the password itself. */
const turnKey = ({ username, credentials }: TurnPair) => createHash('md5').update(`${username}:${TURN_REALM}:${credentials}`).digest('hex')

/** Writes the pair into the database of users of coturn, where the relay reads it. Nothing changes when it is there already. */
export function writeTurnUsers(path: string, pair: TurnPair): void {
  mkdirSync(dirname(path), { recursive: true })

  const database = new DatabaseSync(path)
  const key = turnKey(pair)

  try {
    database.exec(TURN_SCHEMA)
    const known = database.prepare('SELECT hmackey FROM turnusers_lt WHERE realm = ? AND name = ?').get(TURN_REALM, pair.username) as
      { hmackey?: string } | undefined

    if (known?.hmackey !== key) database.prepare('INSERT OR REPLACE INTO turnusers_lt VALUES (?, ?, ?)').run(TURN_REALM, pair.username, key)
  } finally {
    database.close()
  }
}

/**
 * The environment `GET /api/webrtc` reads: with the shipped relay when no
 * other is named, on `host`, the one the browsers reach the game at.
 */
export function withShippedRelay(env: Environment, pair: TurnPair, host: string): Environment {
  if (env.TURN_URLS?.trim() || !host) return env

  return {
    ...env,
    TURN_URLS: [`turn:${host}:${TURN_PORT}?transport=udp`, `turn:${host}:${TURN_PORT}?transport=tcp`].join(','),
    TURN_USERNAME: pair.username,
    TURN_CREDENTIALS: pair.credentials,
  }
}
