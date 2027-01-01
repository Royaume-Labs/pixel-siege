/*
 * The voice relay shipped with the game: coturn, run by the compose file
 * beside the server. The server draws a pair of credentials at its first
 * start, keeps it in the store and writes it where coturn reads its users,
 * its configuration file: nothing is to be configured. `TURN_URLS`,
 * `TURN_USERNAME` and `TURN_CREDENTIALS` name another relay instead.
 */
import { createHash, randomBytes } from "node:crypto"
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { dirname } from "node:path"
import type { Environment } from "@/shared/voice/ice-servers"
import type { MetaStore } from "./game-store.ts"

/** The realm of the shipped relay: the key of a user is drawn from it. */
export const TURN_REALM = "pixel-siege"
/** Where coturn listens, UDP and TCP: the ports the compose file publishes. */
export const TURN_PORT = 3478
/**
 * The users of coturn, in the data folder: its configuration file, where the
 * relay reads the pair at its start.
 */
export const TURN_USERS_FILE = "turnserver.conf"
/** The keys of the pair in the store, `null` until drawn or given. */
const USERNAME = "turn-username"
const CREDENTIALS = "turn-credentials"

export interface TurnPair {
  username: string
  credentials: string
}

export interface TurnCredentials extends TurnPair {
  /** True when this start drew the pair: a relay outside the compose file needs it from here. */
  drawn: boolean
}

/** The host of an address: no scheme, no path, no port. */
export const hostOf = (address: string): string => {
  const host = address
    .trim()
    .replace(/^[a-z][a-z0-9+.-]*:\/\//i, "")
    .split(/[/?#]/, 1)[0]!

  return host.startsWith("[") ? host.slice(0, host.indexOf("]") + 1) : host.replace(/:\d+$/, "")
}

/**
 * The pair the relay and the browsers share: the variables when set, else the
 * one drawn at the first start and kept in the store. Whoever comes first
 * decides, should two servers start together.
 */
export const turnCredentials = async (env: Environment, store: MetaStore): Promise<TurnCredentials> => {
  const [known, knownPassword] = await Promise.all([
    store.meta(USERNAME),
    store.meta(CREDENTIALS),
  ])

  const [username, credentials] = await Promise.all([
    env.TURN_USERNAME || store.remember(USERNAME, `siege-${randomBytes(6).toString("hex")}`),
    env.TURN_CREDENTIALS || store.remember(CREDENTIALS, randomBytes(24).toString("base64url")),
  ])

  return {
    username,
    credentials,
    drawn: known === null && knownPassword === null && !env.TURN_USERNAME && !env.TURN_CREDENTIALS,
  }
}

/** The key coturn keeps for a long-term credential: it never stores the password itself. */
const turnKey = ({ username, credentials }: TurnPair) => createHash("md5").update(`${username}:${TURN_REALM}:${credentials}`).digest("hex")

/** The static account of coturn, as its configuration file states it: the realm, then the user and their key in hexadecimal. */
const turnConfig = ({ username }: TurnPair, key: string) => `realm=${TURN_REALM}\nuser=${username}:0x${key}\n`

/**
 * Writes the pair into the configuration of coturn, where the relay reads it
 * at its start. Nothing is written when the file says that already.
 */
export const writeTurnUsers = (path: string, pair: TurnPair): void => {
  const config = turnConfig(pair, turnKey(pair))

  mkdirSync(dirname(path), { recursive: true })

  try {
    if (readFileSync(path, "utf8") === config) return
  } catch (error) {
    // A file yet to be written is the reason to go on; any other failure is not.
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error
  }

  writeFileSync(path, config, "utf8")
}

/**
 * The environment `GET /api/webrtc` reads: with the shipped relay when no
 * other is named, on `host`, the one the browsers reach the game at.
 */
export const withShippedRelay = (env: Environment, pair: TurnPair, host: string): Environment => {
  if (env.TURN_URLS?.trim() || !host) return env

  return {
    ...env,
    TURN_URLS: [`turn:${host}:${TURN_PORT}?transport=udp`, `turn:${host}:${TURN_PORT}?transport=tcp`].join(","),
    TURN_USERNAME: pair.username,
    TURN_CREDENTIALS: pair.credentials,
  }
}
