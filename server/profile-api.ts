/*
 * The profile of a player: their level, what their XP opens, their classes,
 * their boosts, their finishes and the attachments they bought. `GET
 * /api/profile` reads it; `POST /api/profile/xp` reports a cleared wave and
 * this server alone counts the XP of it, the share a replay keeps, the soft
 * cap of the day and the levels passed; `POST /api/profile/prestige` goes
 * prestigious once the last level is reached; the class routes change the
 * classes and the one chosen, and `POST /api/profile/attachments` puts an
 * attachment on a weapon of a class or takes it off.
 * The browser only shows what is answered: it never computes a level.
 */
import type { IncomingMessage, ServerResponse } from "node:http"
import type { BoostId } from "@/game/data/boosts"
import { DIFFICULTIES, type DifficultyId } from "@/game/data/difficulties"
import { isInPlay } from "@/game/data/kingdom-arms"
import { convertedXp, DAILY_SOFT_CAP, difficultiesAt, KING_FIRST_FALL_XP, killXp, royCap, royShare, standingFromXp, unlocksAt, waveXp, withBoost, xpAfterSoftCap, type Standing, type Unlocks } from "@/game/data/progression"
import { SIDEARMS } from "@/game/data/sidearms"
import { WAVES } from "@/game/data/waves"
import { ATTACHMENT_MOUNTS, type AttachmentMount } from "@/game/weapons/attachments"
import { PLAY_MODES, type PlayMode } from "@/shared/types/telemetry"
import { attachmentIn, canEnterMain, canEnterSide, className, DEFAULT_CLASS, isDefaultClass, nameIn, rarityIn, slotLevel, tunesIn } from "./class-rules.ts"
import type { BoostStock, ClassRow, ClassWeapon, GameStore, ProgressRow } from "./game-store.ts"
import { readBody } from "./games-api.ts"
import { log } from "./log.ts"
import { createBurst, createQueue, freshPlayer, playerOf, replyWith, utcDay, type Player, type UserOf } from "./profile-player.ts"
import type { QuestReports } from "./quests-api.ts"

export interface Class {
  slot: number
  name: string
  main: ClassWeapon
  side: ClassWeapon
}

export interface Profile {
  standing: Standing
  xpToday: {
    day: string
    earned: number
    softCap: number
  }
  roy: {
    cap: number
    share: number
    earnedToday: number
  }
  unlocks: Unlocks
  /** The three slots; an empty one is `null`. */
  classes: (Class | null)[]
  classSlot: number
  boosts: {
    stock: BoostStock[]
    running: {
      id: BoostId
      endsAt: number
    } | null
  }
  finishes: {
    owned: string[]
    worn: string | null
  }
  /** The attachments bought with ROY; those a level opens are read off the catalogue. */
  attachments: { owned: string[] }
}

interface WaveReport {
  wave: number
  difficulty: DifficultyId
  kills: number
  /** The king fell to end this run, played in `mode`: said by the report of its end, paid once a player, and the run is counted here. */
  king?: true
  mode?: PlayMode
}

/** What the XP of a wave keeps, by how many times the player came back to it: whole, a half, a third, a fourth, a fifth, then nothing. */
const REPLAY_SHARES = [1, 1 / 2, 1 / 3, 1 / 4, 1 / 5]
/** Calls one player may make within the window, as the other APIs. */
const WINDOW_MS = 10_000
const BURST = 30

const own = (value: unknown): Record<string, unknown> | null =>
  value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null

/** A cleared wave, if the report can be true. `replayed` is accepted and never read: this server counts the replays. */
export const waveReportIn = (value: unknown): WaveReport | null => {
  const { wave, difficulty, kills } = own(value) ?? {}
  const known = typeof difficulty === "string" && Object.hasOwn(DIFFICULTIES, difficulty)

  if (!Number.isInteger(wave) || Number(wave) < 1 || Number(wave) > WAVES.total) return null
  if (!known || !Number.isInteger(kills) || Number(kills) < 0 || Number(kills) > WAVES.maxCount) return null

  const body = own(value)
  const mode = body?.mode
  const king = body?.king === true && PLAY_MODES.some((played) => played === mode)

  return {
    wave: Number(wave),
    difficulty: difficulty as DifficultyId,
    kills: Number(kills),
    ...(king ? { king: true as const, mode: mode as PlayMode } : {}),
  }
}

/** The weapon sent for a slot: `undefined` when none is, `null` when it is no weapon in play, `"locked"` when it cannot enter. */
const weaponIn = (sent: unknown, held: ClassWeapon | undefined, level: number, canEnter: (id: string, level: number) => boolean):
  ClassWeapon | "locked" | null | undefined => {
  if (sent === undefined) return held

  const given = own(sent)

  if (!given || typeof given.id !== "string" || !isInPlay(given.id)) return null
  // The weapon held keeps its rarity, its levels and its attachments, whatever came with it.
  if (held && given.id === held.id) return held

  return canEnter(given.id, level) ? { id: given.id, rarity: rarityIn(given.rarity) ?? 0, tunes: {}, attachments: {} } : "locked"
}

export const createProfileApi = (store: GameStore, userOf: UserOf, signInConfigured: boolean, {
  now = Date.now,
  currency = "roy",
  onWaveCleared,
}: {
  now?: () => number
  currency?: string
  /** Told of a cleared wave the player reached: the quests count it, and say what it finished. */
  onWaveCleared?: QuestReports["waveCleared"]
} = {}) => {
  const alone = createQueue()
  const tooMany = createBurst(WINDOW_MS, BURST, now)

  /** The greatest wave a player ever reached, as the telemetry and the ROY runs counted it, and the runs they won. */
  const bestWaveEver = async (player: Player) => {
    const counted = await Promise.all(PLAY_MODES.map((mode) => store.playerCounters(player.key, mode)))

    const reached = player.discordId ? ((await store.royRun(player.discordId))?.reached ?? 0) : 0

    return {
      bestWave: Math.max(...counted.map(({ bestWave }) => bestWave), reached),
      runs: counted.reduce((sum, { runs }) => sum + runs, 0),
      kills: counted.reduce((sum, { kills }) => sum + kills, 0),
      victories: counted.reduce((sum, { victories }) => sum + victories, 0),
    }
  }

  /** The first slot always holds a class: the one every player starts with. */
  const writeDefaultClass = async (player: Player) => {
    if (!(await store.classes(player.key)).some(({ slot }) => slot === 1)) await store.saveClass(player.key, DEFAULT_CLASS)
  }

  /**
   * The progression of a player. The first time it is read, what the game
   * counted of them before becomes their XP, once.
   */
  const ensure = async (player: Player): Promise<ProgressRow> => {
    const kept = await store.progress(player.key)

    await writeDefaultClass(player)

    if (kept?.converted) return kept

    const history = await bestWaveEver(player)

    const row: ProgressRow = {
      xp: convertedXp(history),
      prestiges: kept?.prestiges ?? 0,
      xpTodayDay: kept?.xpTodayDay ?? "",
      xpToday: kept?.xpToday ?? 0,
      reached: kept?.reached ?? history.bestWave,
      converted: true,
      classSlot: kept?.classSlot ?? 1,
    }

    await store.saveProgress(player.key, row)
    log("profile converted", { discord: player.discordId, ...history, xp: row.xp })
    return row
  }

  /** The boost that runs, as long as it runs: one that ended is forgotten. */
  const runningOf = async (player: Player) => {
    const running = await store.boostRunning(player.key)

    if (!running) return null
    if (running.endsAt > now()) return { id: running.boost, endsAt: running.endsAt }

    await store.endBoost(player.key)
    return null
  }

  /** The attachments a player bought, as the classes may mount them. */
  const ownedAttachments = async (key: string) => (await store.attachments(key, currency)).filter((row) => row.owned).map(({ attachment }) => attachment)

  /** The profile as it stands: asked for inside a call already alone. */
  const readProfile = async (player: Player): Promise<Profile> => {
    const row = await ensure(player)

    const standing = standingFromXp(row.xp, row.prestiges)
    const day = utcDay(now())
    const cap = royCap(standing.level, standing.prestige)
    const classes = await store.classes(player.key)

    return {
      standing,
      xpToday: { day, earned: row.xpTodayDay === day ? row.xpToday : 0, softCap: DAILY_SOFT_CAP },
      roy: { cap, share: royShare(cap), earnedToday: player.discordId ? await store.royEarned(day, player.discordId) : 0 },
      unlocks: unlocksAt(standing.level),
      classes: [1, 2, 3].map((slot) => classes.find((held) => held.slot === slot) ?? null),
      classSlot: row.classSlot,
      boosts: { stock: await store.boosts(player.key), running: await runningOf(player) },
      finishes: {
        owned: (await store.finishes(player.key, currency)).filter((finish) => finish.owned).map(({ finish }) => finish),
        worn: await store.wornFinish(player.key),
      },
      attachments: { owned: await ownedAttachments(player.key) },
    }
  }

  const profileOf = (player: Player) => alone(player.key, () => readProfile(player))

  /** The XP of a cleared wave, `null` when the player never reached it. */
  const gainXp = (player: Player, report: WaveReport) =>
    alone(player.key, async () => {
      const row = await ensure(player)

      const day = utcDay(now())

      const history = await bestWaveEver(player)

      if (report.wave > history.bestWave) return null

      // A replay counts for the quests in full: they are told before the share of the XP is known.
      const quests = (await onWaveCleared?.(player, report)) ?? []

      // A wave strictly below the least one never cleared was cleared before: a replay, whatever the body says.
      const replayed = report.wave < row.reached
      const replays = replayed ? await store.replayWave(player.key, report.wave) : 0
      // A difficulty the level does not open is played as a guest of a squad: it earns as in Normal.
      const multiplier =
        DIFFICULTIES[difficultiesAt(standingFromXp(row.xp, row.prestiges).level).includes(report.difficulty) ? report.difficulty : "normal"].scoreMul
      const earned = waveXp(report.wave, multiplier) + killXp(report.kills, multiplier)
      // The first fall of the king is the player's first victory, whichever mode: once, and neither a boost nor the share of a replay touches it.
      const firstFall = report.king && history.victories === 0
      const king = firstFall ? Math.round(KING_FIRST_FALL_XP * multiplier) : 0
      const boosted = (await runningOf(player)) !== null
      const earnedToday = row.xpTodayDay === day ? row.xpToday : 0
      const gained = xpAfterSoftCap(earnedToday, Math.round((boosted ? withBoost(earned) : earned) * (REPLAY_SHARES[replays] ?? 0)) + king)
      const before = standingFromXp(row.xp, row.prestiges)
      const standing = standingFromXp(row.xp + gained, row.prestiges)
      const levelUps = Array.from({ length: standing.level - before.level }, (_, index) => before.level + index + 1)

      // Clearing a wave reaches the next one: from then on, it is one the player goes back to.
      await store.saveProgress(player.key, {
        ...row,
        xp: row.xp + gained,
        xpTodayDay: day,
        xpToday: earnedToday + gained,
        reached: Math.max(row.reached, report.wave + 1),
      })
      // The run the king's fall ends is counted here, once paid: no fall is paid again, and the game does not count that run a second time.
      let counted = false

      if (firstFall && report.mode) {
        await store.recordRun(player.key, report.mode, WAVES.total, true)
        counted = true
      }
      log("xp gained", { discord: player.discordId, wave: report.wave, gained, replayed, boosted, king, counted })
      return { gained, standing, levelUps, ...(counted && { counted: true as const }), ...(quests.length && { quests }) }
    })

  const goPrestigious = (player: Player) =>
    alone(player.key, async () => {
      const row = await ensure(player)

      if (!standingFromXp(row.xp, row.prestiges).ready) return null

      await store.saveProgress(player.key, { ...row, xp: 0, prestiges: row.prestiges + 1 })
      log("prestige", { discord: player.discordId, prestiges: row.prestiges + 1 })
      return readProfile(player)
    })

  /**
   * The kit of the last saved game of a player of before, as the class of
   * their first slot, `null` when it cannot be true.
   */
  const adoptedIn = (value: unknown): ClassRow | null => {
    const { main, side, tunes } = own(value) ?? {}
    const held = own(main)
    const small = own(side)
    const levels = own(tunes) ?? {}

    if (!held || !small || typeof held.id !== "string" || typeof small.id !== "string") return null
    if (!isInPlay(held.id) || !SIDEARMS.has(small.id) || !isInPlay(small.id)) return null

    const mainRarity = rarityIn(held.rarity)
    const sideRarity = rarityIn(small.rarity)
    const mainTunes = tunesIn(levels[held.id], held.id)
    const sideTunes = tunesIn(levels[small.id], small.id)

    if (mainRarity === null || sideRarity === null || mainTunes === null || sideTunes === null) return null

    return {
      slot: 1,
      name: className(1),
      main: {
        id: held.id,
        rarity: mainRarity,
        tunes: mainTunes,
        attachments: {},
      },
      side: {
        id: small.id,
        rarity: sideRarity,
        tunes: sideTunes,
        attachments: {},
      },
    }
  }

  const adoptClass = (player: Player, adopted: ClassRow) =>
    alone(player.key, async () => {
      await ensure(player)

      // Once: a player who already changed the class of their first slot keeps it.
      const held = (await store.classes(player.key)).find(({ slot }) => slot === 1)

      if (held && !isDefaultClass(held)) return false

      await store.saveClass(player.key, adopted)
      log("class adopted", { discord: player.discordId, main: adopted.main.id, side: adopted.side.id })
      return readProfile(player)
    })

  /** `null` for a request that cannot be true, `"locked"` while the slot is shut. */
  const changeClass = (player: Player, value: unknown): Promise<Profile | null | "locked"> => {
    const { slot, main, side, name } = own(value) ?? {}
    const level = slotLevel(slot)

    if (level === null || (main === undefined && side === undefined && name === undefined)) return Promise.resolve(null)

    return alone(player.key, async () => {
      const row = await ensure(player)

      const standing = standingFromXp(row.xp, row.prestiges)

      if (standing.level < level) return "locked"

      const held = (await store.classes(player.key)).find(({ slot: at }) => at === Number(slot))
      const nextMain = weaponIn(main, held?.main, standing.level, canEnterMain)
      const nextSide = weaponIn(side, held?.side, standing.level, canEnterSide)

      // A class holds two weapons: a slot with no class takes none short of both.
      if (nextMain === null || nextSide === null) return null
      if (nextMain === "locked" || nextSide === "locked") return "locked"
      if (!nextMain || !nextSide) return null

      const next: ClassRow = { slot: Number(slot), name: nameIn(name) ?? held?.name ?? className(Number(slot)), main: nextMain, side: nextSide }

      await store.saveClass(player.key, next)
      log("class changed", { discord: player.discordId, slot: next.slot })
      return readProfile(player)
    })
  }

  const chooseSlot = (player: Player, value: unknown): Promise<Profile | null | "empty"> => {
    const { slot } = own(value) ?? {}

    if (slotLevel(slot) === null) return Promise.resolve(null)

    return alone(player.key, async () => {
      const row = await ensure(player)

      if (!(await store.classes(player.key)).some(({ slot: at }) => at === Number(slot))) return "empty"

      await store.saveProgress(player.key, { ...row, classSlot: Number(slot) })
      return readProfile(player)
    })
  }

  /**
   * Puts an attachment on the `mount` of a weapon of a class, or takes it off
   * with `null`. `null` for a request that cannot be true, `"locked"` while
   * the slot is shut or the attachment is not the player's yet, `"empty"`
   * for a slot without a class.
   */
  const mountAttachment = (player: Player, value: unknown): Promise<Profile | null | "locked" | "empty"> => {
    const { slot, weapon, mount, attachment } = own(value) ?? {}
    const level = slotLevel(slot)
    const id = typeof attachment === "string" ? attachment : null

    if (
      level === null ||
      (weapon !== "main" && weapon !== "side") ||
      !ATTACHMENT_MOUNTS.includes(mount as AttachmentMount) ||
      (attachment !== null && id === null)
    ) {
      return Promise.resolve(null)
    }

    return alone(player.key, async () => {
      const row = await ensure(player)

      const standing = standingFromXp(row.xp, row.prestiges)

      if (standing.level < level) return "locked"

      const held = (await store.classes(player.key)).find(({ slot: at }) => at === Number(slot))

      if (!held) return "empty"

      const picked = id === null ? null : attachmentIn(id, held[weapon].id, mount, standing.level, await ownedAttachments(player.key))

      // An attachment not made for the weapon.
      if (picked === null && id !== null) return null
      if (picked === "locked") return "locked"

      const mounted: Partial<Record<AttachmentMount, string>> = { ...held[weapon].attachments }
      if (id === null) delete mounted[mount as AttachmentMount]
      else mounted[mount as AttachmentMount] = id

      await store.saveClass(player.key, {
        ...held,
        [weapon]: { ...held[weapon], attachments: mounted },
      })
      log("attachment mounted", { discord: player.discordId, slot: Number(slot), weapon, mount: String(mount), attachment: id })
      return readProfile(player)
    })
  }

  /** The fields of the JSON object sent, `undefined` when it is not one. */
  const bodyOf = async (request: IncomingMessage) => {
    try {
      const body: unknown = JSON.parse((await readBody(request)) ?? "")

      return own(body) ?? undefined
    } catch {
      return undefined
    }
  }

  const refused = (reply: ReturnType<typeof replyWith>, outcome: null | "locked" | "empty") =>
    reply(outcome === null ? 400 : outcome === "locked" ? 403 : 404, { error: outcome ?? "bad-request" })

  const answer = async (request: IncomingMessage, response: ServerResponse, pathname: string) => {
    const headers: Record<string, string> = {}
    const reply = replyWith(response, headers)
    let player = playerOf(request, userOf, signInConfigured)

    if (pathname === "/api/profile" && request.method === "GET") {
      if (!player && !signInConfigured) player = freshPlayer(headers)

      return player ? reply(200, await profileOf(player)) : reply(401)
    }

    if (pathname === "/api/profile/classes" && request.method === "GET") {
      if (!player) return reply(401)
      if (tooMany(player.key)) return reply(429)

      const profile = await profileOf(player)
      return reply(200, { classes: profile.classes, classSlot: profile.classSlot })
    }

    const actions: Record<string, (player: Player, body: Record<string, unknown>) => Promise<unknown>> = {
      "/api/profile/prestige": goPrestigious,
      "/api/profile/xp": async (member, body) => {
        const report = waveReportIn(body)

        return report ? ((await gainXp(member, report)) ?? "unreached") : null
      },
      "/api/profile/adopt-class": async (member, body) => {
        const adopted = adoptedIn(body)

        return adopted ? adoptClass(member, adopted) : null
      },
      "/api/profile/classes": (member, body) => changeClass(member, body),
      "/api/profile/class-slot": (member, body) => chooseSlot(member, body),
      "/api/profile/attachments": (member, body) => mountAttachment(member, body),
    }
    const action = actions[pathname]

    if (!action) return reply(404)
    if (request.method !== "POST") return reply(405)
    if (!player) return reply(401)
    // A JSON type cannot be sent by another site without its consent.
    if (request.headers["content-type"] !== "application/json") return reply(415)
    if (tooMany(player.key)) return reply(429)

    const body = await bodyOf(request)

    if (!body) return reply(400)

    const outcome = await action(player, body)

    if (pathname === "/api/profile/prestige") return outcome ? reply(200, outcome as Profile) : reply(409, { error: "not-ready" })
    if (outcome === false) return reply(409, { error: "adopted" })
    if (outcome === null || outcome === "locked" || outcome === "empty") return refused(reply, outcome)
    if (outcome === "unreached") return reply(403, { error: "unreached" })

    return reply(200, outcome)
  }

  const ROUTES = [
    "/api/profile",
    "/api/profile/prestige",
    "/api/profile/xp",
    "/api/profile/adopt-class",
    "/api/profile/classes",
    "/api/profile/class-slot",
    "/api/profile/attachments",
  ]

  /** @returns False when the request is not about the profile. */
  const handle = (request: IncomingMessage, response: ServerResponse): boolean => {
    const { pathname } = new URL(request.url ?? "/", "http://localhost")

    if (!ROUTES.includes(pathname)) return false

    answer(request, response, pathname).catch((error: unknown) => {
      console.error("Profile request failed", error)
      response.writeHead(502).end()
    })
    return true
  }

  /** Changes the ledger of a player as `change` says, alone, and answers the profile that follows: what a wave report and the development gifts go through. */
  const changeLedger = (player: Player, change: (row: ProgressRow) => ProgressRow) =>
    alone(player.key, async () => {
      await store.saveProgress(player.key, change(await ensure(player)))
      return readProfile(player)
    })

  return { handle, profileOf, changeLedger }
}
