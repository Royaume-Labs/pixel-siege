/*
 * The daily quests of a player: `GET /api/profile/quests` lists the series
 * they hold with how far each went, `POST /api/profile/quests/claim` takes
 * the reward of a finished one, once. The series is drawn by the generator
 * of the game, seeded by the player, the day and the rank of the series,
 * and lives 24 hours; a series all claimed gives way to another at once.
 * The progress is counted here, from the kills and the cleared waves the
 * telemetry and the profile report: the browser never sends any. The XP
 * goes through the ledger of the level, the ROY through the bank, under the
 * cap of the level.
 */

import type { IncomingMessage, ServerResponse } from "node:http"
import { drawQuests, QUEST_MEMORY_DAYS } from "@/game/core/quest-draw"
import { royCap, royShare, standingFromXp, type Standing } from "@/game/data/progression"
import { WEAPON_FAMILY, QUESTS_BY_ID } from "@/game/data/quests/bank"
import { questGoal, questReward, type Quest } from "@/game/data/quests/quests"
import { questLabel, TIER_NAMES } from "@/game/data/quests/wording"
import { QUEST_TIERS, type QuestClaim, type QuestSlot, type QuestsAnswer, type QuestTier } from "@/shared/types/quests"
import type { KillDetail } from "@/shared/types/telemetry"
import type { createDiscordAuth } from "./discord-auth.ts"
import type { ClassRow, GameStore, ProgressRow, QuestDrawRow, QuestTally } from "./game-store.ts"
import { readBody } from "./games-api.ts"
import { log } from "./log.ts"
import { createBurst, createQueue, freshPlayer, objectIn, playerOf, replyWith, utcDay, type Player } from "./profile-player.ts"
import type { Profile } from "./profile-api.ts"
import { canOffer, countsFor, goalWave, SERIES_MS, tunedAt, waveWon, type Holder } from "./quest-rules.ts"
import { createRoyBank, type RoyConfig } from "./roy.ts"

/** Calls one player may make within the window, as the other APIs. */
const WINDOW_MS = 10_000
const BURST = 30
/** The level the quests open at, and the one of the fourth quest. */
const OPEN_LEVEL = 1
const FOURTH_LEVEL = 45
const MEMORY_MS = QUEST_MEMORY_DAYS * 24 * 60 * 60 * 1000
const NO_TALLY: QuestTally = {
  total: 0,
  families: {},
  weapons: {},
}

export interface QuestLedger {
  profileOf(player: Player): Promise<Profile>
  /** Changes the ledger of a player, alone, and answers the profile that follows. */
  changeLedger(player: Player, change: (row: ProgressRow) => ProgressRow): Promise<Profile>
}

/** What the other routes tell the quests of a run, as the reports come. */
export interface QuestReports {
  /** The kills of a report: the quests of kills count them; nothing is said until the wave is cleared. */
  kills(player: Player, details: readonly KillDetail[]): Promise<readonly string[]>
  /** A cleared wave the run goes on from. @returns The labels of the quests done and not said yet. */
  waveCleared(player: Player, report: { difficulty: string }): Promise<readonly string[]>
  /** The run is over: the kills of its last wave count for no wave. */
  runEnded(player: Player): Promise<void>
}

type Claimed = QuestClaim | null | "not-done" | "claimed" | "unavailable" | "locked"

/** The quest a row holds: every row was drawn from the bank, so the bank knows it. */
const questOf = (row: QuestDrawRow): Quest => QUESTS_BY_ID.get(row.quest)!

export function createQuestsApi(
  store: GameStore,
  userOf: ReturnType<typeof createDiscordAuth>["userOf"],
  signInConfigured: boolean,
  profile: QuestLedger,
  {
    now = Date.now,
    roy = null,
    fetch: send = fetch,
  }: {
    now?: () => number
    roy?: RoyConfig | null
    fetch?: typeof fetch
  } = {},
) {
  const alone = createQueue()
  const tooMany = createBurst(WINDOW_MS, BURST, now)
  const bank = createRoyBank(send)

  /** The quests of the series a player holds, `[]` before their first draw or once it expired. */
  const heldBy = async (key: string, at: number): Promise<QuestDrawRow[]> => {
    const live = (await store.questDraws(key)).filter((row) => row.drawnAt + SERIES_MS > at)
    const series = live.at(-1)?.series

    return series === undefined ? [] : live.filter((row) => row.series === series)
  }

  /** The slot of a drawn quest, as the browser shows it. */
  const slotOf = (row: QuestDrawRow): QuestSlot => {
    const quest = questOf(row)
    const reward = questReward(quest, row.tier)

    return {
      id: quest.id,
      kind: quest.kind,
      tier: row.tier,
      label: questLabel(quest, row.goal),
      progress: Math.min(row.progress, row.goal),
      goal: row.goal,
      xp: reward.xp,
      roy: reward.roy,
      done: row.doneAt > 0,
      claimed: row.claimedAt > 0,
    }
  }

  /** The row with its progress kept, done once it reaches its goal. */
  const progressed = async (key: string, row: QuestDrawRow, progress: number, at: number): Promise<QuestDrawRow> => {
    const next = { ...row, progress: Math.min(progress, row.goal), doneAt: row.doneAt || (progress >= row.goal ? at : 0) }

    if (next.progress !== row.progress || next.doneAt !== row.doneAt) await store.saveQuestDraw(key, next)
    return next
  }

  /** What the player holds, as the tunes of the classes are read: a tune is the server's alone, nothing reports it. */
  const tuneProgress = (classes: readonly ClassRow[], stat: NonNullable<Quest["stat"]>): number => Math.max(0, ...Object.values(tunedAt({ classes }, stat)))

  /**
   * The series a player holds, drawn now if they hold none, or once the
   * one they hold is all claimed. Asked for inside a call already alone.
   */
  const seriesOf = async (player: Player, read: Profile, classes: readonly ClassRow[], progress: ProgressRow): Promise<QuestDrawRow[]> => {
    const at = now()
    const held = await heldBy(player.key, at)

    if (held.length && !held.every(({ claimedAt }) => claimedAt > 0)) return held

    const all = await store.questDraws(player.key)
    const series = (all.at(-1)?.series ?? -1) + 1
    const recent = new Set(all.filter(({ drawnAt }) => drawnAt > at - MEMORY_MS).map(({ quest }) => quest))
    const holder: Holder = { level: read.standing.level, killed: await store.killedKinds(player.key), classes }
    const tiers: readonly QuestTier[] = read.standing.level >= FOURTH_LEVEL ? [...QUEST_TIERS, "hard"] : QUEST_TIERS
    const drawn = drawQuests({
      player: player.discordId ?? player.key,
      day: utcDay(at),
      series,
      tiers,
      canOffer: (quest) => canOffer(quest, holder),
      recent,
    })
    const wave = goalWave(progress.reached)
    const rows = drawn.map(({ quest, tier }) => ({ series, quest: quest.id, tier, goal: questGoal(quest, tier, wave), drawnAt: at }))

    await store.addQuestDraws(player.key, rows)
    await store.forgetQuestDraws(at - MEMORY_MS)
    log("quests drawn", { discord: player.discordId, series, quests: rows.map(({ quest }) => quest).join(", ") })
    return (await store.questDraws(player.key)).filter((row) => row.series === series)
  }

  /** The series held, every tune-level quest read off the classes. Asked for inside a call already alone. */
  const settled = async (player: Player, at: number): Promise<Profile | null> => {
    const read = await profile.profileOf(player)

    if (read.standing.level < OPEN_LEVEL) return null

    const classes = await store.classes(player.key)
    const rows = await seriesOf(player, read, classes, (await store.progress(player.key))!)

    for (const row of rows) {
      const quest = questOf(row)

      if (quest.stat && row.doneAt === 0) await progressed(player.key, row, tuneProgress(classes, quest.stat), at)
    }

    return read
  }

  /** The answer of the list: the series held, its quests and how far they went. */
  const list = (player: Player) =>
    alone(player.key, async (): Promise<QuestsAnswer> => {
      const at = now()
      const read = await settled(player, at)

      if (!read) return {
        open: false,
        opensAt: OPEN_LEVEL,
        series: 0,
        drawnAt: null,
        endsAt: null,
        slots: [],
      }

      const rows = await heldBy(player.key, at)

      return {
        open: true,
        opensAt: OPEN_LEVEL,
        series: rows[0]?.series ?? 0,
        drawnAt: rows[0]?.drawnAt ?? null,
        endsAt: rows[0] ? rows[0].drawnAt + SERIES_MS : null,
        slots: rows.map(slotOf),
      }
    })

  /** The reward of a finished quest: taken once, the XP through the ledger, the ROY through the bank. */
  const claim = (player: Player, id: unknown): Promise<Claimed> => {
    if (typeof id !== "string") return Promise.resolve(null)

    return alone(player.key, async (): Promise<Claimed> => {
      const at = now()
      const read = await settled(player, at)

      if (!read) return "locked"

      const row = (await heldBy(player.key, at)).find(({ quest }) => quest === id)

      if (!row) return null
      if (row.doneAt === 0) return "not-done"
      if (row.claimedAt > 0) return "claimed"

      const progress = (await store.progress(player.key))!
      const before = standingFromXp(progress.xp, progress.prestiges)
      const { xp, roy: reward } = questReward(questOf(row), row.tier)
      // The ROY first: a bank that cannot be asked leaves the quest to be claimed again, with nothing written.
      const royPaid = await payRoy(player, standingFromXp(progress.xp + xp, progress.prestiges), row, reward)

      if (royPaid === "unavailable") return "unavailable"

      const day = utcDay(at)
      const paid = await profile.changeLedger(player, (held) => ({
        ...held,
        xp: held.xp + xp,
        xpTodayDay: day,
        xpToday: (held.xpTodayDay === day ? held.xpToday : 0) + xp,
      }))

      await store.saveQuestDraw(player.key, { ...row, claimedAt: at })
      const levelUps = Array.from({ length: paid.standing.level - before.level }, (_, index) => before.level + index + 1)

      log("quest claimed", { discord: player.discordId, quest: row.quest, xp, roy: royPaid, levelUps: levelUps.join(", ") })
      return {
        slot: { ...slotOf(row), claimed: true },
        xp,
        roy: royPaid,
        balance: null,
        standing: paid.standing,
        levelUps,
      }
    })
  }

  /**
   * The ROY of a quest: under the cap of the level and in its share, as
   * the rewards of the waves; `0` when the cap of the day is full or the
   * bank's, `"unavailable"` when the bank cannot be asked.
   */
  const payRoy = async (player: Player, standing: Standing, row: QuestDrawRow, reward: number): Promise<number | "unavailable"> => {
    if (!roy || !player.discordId || reward <= 0) return 0

    const day = utcDay(now())
    const cap = Math.min(roy.dailyReward, royCap(standing.level, standing.prestige))
    const amount = Math.min(
      Math.round(reward * royShare(royCap(standing.level, standing.prestige))),
      Math.max(0, cap - (await store.royEarned(day, player.discordId))),
    )

    if (amount <= 0) return 0

    let budget = await store.royBudget(day)

    if (budget === null) {
      const bankAnswer = await bank.call(roy, "/bank").catch(() => null)

      if (!bankAnswer?.ok) return "unavailable"

      const { balance } = (await bankAnswer.json()) as { balance: number }

      budget = Number.isFinite(balance) ? Math.max(0, Math.floor(balance * roy.bankShare)) : 0
      await store.roySpendBudget(day, budget)
    }

    if (amount > budget) return 0

    // Counted before the payout: one that fails unanswered may have passed. The id says the quest, so the bank applies it once.
    await store.roySpendBudget(day, budget - amount)
    await store.royEarn(day, player.discordId, amount)
    const payout = {
      transactionID: `quest:${player.discordId}:${row.series}:${row.quest}`,
      discordID: player.discordId,
      amount,
      reason: `Pixel Siege : quête ${TIER_NAMES[row.tier].toLowerCase()}`,
    }
    const answer = await bank.call(roy, "/bank/payouts", payout).catch(() => null)

    return answer?.ok ? amount : 0
  }

  /** The labels of the quests done and not said yet: what the game shows a notice of. */
  const unsaid = async (key: string, at: number): Promise<readonly string[]> => {
    const rows = (await heldBy(key, at)).filter(({ doneAt, saidAt }) => doneAt > 0 && saidAt === 0)

    for (const row of rows) await store.saveQuestDraw(key, { ...row, saidAt: at })
    return rows.map((row) => questLabel(questOf(row), row.goal))
  }

  /** The kills of a report: the quests of kills count them, and the wave under way grows. */
  const kills = (player: Player, details: readonly KillDetail[]) =>
    alone(player.key, async () => {
      const at = now()
      const held = await heldBy(player.key, at)

      if (!held.length) return [] as const

      const tally: QuestTally = {
        ...NO_TALLY,
        families: {},
        weapons: {},
        ...((await store.questTally(player.key)) ?? {}),
      }

      for (const { weapon, count } of details) {
        const family = WEAPON_FAMILY[weapon]

        tally.total += count
        tally.weapons[weapon] = (tally.weapons[weapon] ?? 0) + count
        if (family) tally.families[family] = (tally.families[family] ?? 0) + count
      }

      await store.saveQuestTally(player.key, tally)

      for (const row of held) {
        const quest = questOf(row)

        if (row.doneAt === 0 && (quest.kind === "kills" || quest.kind === "critical-kills")) {
          await progressed(player.key, row, row.progress + details.reduce((sum, detail) => sum + (countsFor(quest, detail) ? detail.count : 0), 0), at)
        }
      }

      // Said when the wave is cleared: the answer of the kills carries nothing.
      return [] as const
    })

  /** A cleared wave: the quests of waves count it when the share of its kills is theirs. */
  const waveCleared = (player: Player, report: { difficulty: string }) =>
    alone(player.key, async () => {
      const at = now()
      const held = await heldBy(player.key, at)

      if (!held.length) return [] as const

      const tally = await store.questTally(player.key)

      if (tally) {
        const classes = await store.classes(player.key)

        for (const row of held) {
          const quest = questOf(row)

          if (row.doneAt === 0 && (quest.kind === "wave-family" || quest.kind === "wave-tuned")) {
            const won = waveWon(quest, tally, tunedAt({ classes }, quest.stat ?? "damage"), report.difficulty) ? 1 : 0

            await progressed(player.key, row, row.progress + won, at)
          }
        }
      }

      await store.saveQuestTally(player.key, NO_TALLY)
      return unsaid(player.key, at)
    })

  /** The run is over: what its last wave killed counts for no wave. */
  const runEnded = (player: Player) => alone(player.key, () => store.saveQuestTally(player.key, NO_TALLY))

  async function answer(request: IncomingMessage, response: ServerResponse, pathname: string) {
    const headers: Record<string, string> = {}
    const reply = replyWith(response, headers)
    let player = playerOf(request, userOf, signInConfigured)

    if (pathname === "/api/profile/quests" && request.method === "GET") {
      if (!player && !signInConfigured) player = freshPlayer(headers)

      return player ? reply(200, await list(player)) : reply(401)
    }

    if (pathname !== "/api/profile/quests/claim") return reply(404)
    if (request.method !== "POST") return reply(405)
    if (!player) return reply(401)
    // A JSON type cannot be sent by another site without its consent.
    if (request.headers["content-type"] !== "application/json") return reply(415)
    if (tooMany(player.key)) return reply(429)

    let body: Record<string, unknown> | null = null

    try {
      body = objectIn(JSON.parse((await readBody(request)) ?? ""))
    } catch {
      return reply(400)
    }

    const outcome = await claim(player, body?.quest)

    if (outcome === null) return reply(404, { error: "unknown-quest" })
    if (outcome === "locked") return reply(403, { error: "locked" })
    if (outcome === "not-done" || outcome === "claimed") return reply(409, { error: outcome })
    if (outcome === "unavailable") return reply(503, { error: "unavailable" })
    return reply(200, outcome)
  }

  /** @returns False when the request is not about the quests. */
  const handle = (request: IncomingMessage, response: ServerResponse): boolean => {
    const { pathname } = new URL(request.url ?? "/", "http://localhost")

    if (pathname !== "/api/profile/quests" && pathname !== "/api/profile/quests/claim") return false

    answer(request, response, pathname).catch((error: unknown) => {
      console.error("Quests request failed", error)
      response.writeHead(502).end()
    })
    return true
  }

  const reports: QuestReports = { kills, waveCleared, runEnded }

  return { handle, reports, list, claim }
}
