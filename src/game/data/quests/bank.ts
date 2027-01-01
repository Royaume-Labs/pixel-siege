/*
 * The bank of the quests: generated, never written by hand, from the
 * catalogues of the game. Every model is filled with every condition it
 * takes, so its size is the product of its conditions; `quests.test.ts`
 * counts it, and it must never pass under `QUEST_BANK_FLOOR`.
 */

import { DIFFICULTIES, type DifficultyId } from "@/game/data/difficulties"
import { KINGDOM_ARMS } from "@/game/data/kingdom-arms"
import { isBoss } from "@/game/data/boss"
import { QUEST_SHARES, type Quest, type QuestKind, type QuestTier, type WeaponFamily, tuneTier } from "@/game/data/quests/quests"
import { TUNES, TUNE_LEVELS, type TuneStat } from "@/game/data/stations"
import { ZONE_KINDS, type ZoneKind } from "@/shared/types/telemetry"
import { ZOMBIES } from "@/game/data/zombies/index"
import { GOLD_ZOMBIE_KIND } from "@/game/data/zombies/gold"
import { BASE_ZOMBIE } from "@/game/data/zombies/spawn-rules"

/** The bank never passes under this: a model taken out of the game is seen here. */
export const QUEST_BANK_FLOOR = 20_000

/** The weapons in play, in the order of the kingdom's arms. */
export const QUEST_WEAPONS: readonly string[] = Object.keys(KINGDOM_ARMS)

/** The family of every weapon in play; a weapon of a new family is refused by the test until it is named here. */
export const WEAPON_FAMILY: Readonly<Record<string, WeaponFamily>> = {
  pistol: "pistol",
  "compact-pistol": "pistol",
  "semi-automatic-pistol": "pistol",
  "magnum-revolver": "pistol",
  smg: "smg",
  "suppressed-machine-gun": "smg",
  "high-capacity-machine-gun": "smg",
  vector: "smg",
  shotgun: "shotgun",
  "semi-automatic-shotgun": "shotgun",
  mossberg500: "shotgun",
  "automatic-shotgun": "shotgun",
  rifle: "rifle",
  "heavy-assault-rifle": "rifle",
  "tactical-carbine": "rifle",
  "burst-rifle": "rifle",
  sniper: "sniper",
  "anti-materiel-rifle": "sniper",
  "semi-automatic-sniper-rifle": "sniper",
  "heavy-sniper-rifle": "sniper",
  m249: "heavy",
  "belt-fed-machine-gun": "heavy",
  "heavy-machine-gun": "heavy",
  "high-rate-machine-gun": "heavy",
  rocket: "launcher",
  "explosive-grenade-launcher": "launcher",
  railgun: "launcher",
  tesla: "launcher",
  axe: "melee",
  machette: "melee",
  katana: "melee",
  "battle-axe": "melee",
}

/** The weapons in play of a family. */
const family = (of: WeaponFamily): readonly string[] => QUEST_WEAPONS.filter((id) => WEAPON_FAMILY[id] === of)

/** The families, each with the weapons of it. */
export const FAMILIES: Readonly<Record<WeaponFamily, readonly string[]>> = {
  pistol: family("pistol"),
  smg: family("smg"),
  shotgun: family("shotgun"),
  rifle: family("rifle"),
  sniper: family("sniper"),
  heavy: family("heavy"),
  launcher: family("launcher"),
  melee: family("melee"),
}

/** The kinds of zombies the quests count: every one but the bosses of the king's wave, a whole wave on their own. */
export const QUEST_ZOMBIES: readonly string[] = Object.keys(ZOMBIES).filter((kind) => !isBoss(kind))

/** The difficulties the quests of waves name, from the easiest to the hardest. */
const DIFFICULTIES_NAMED: readonly DifficultyId[] = Object.keys(DIFFICULTIES) as DifficultyId[]

/** The share of a wave a kind holds, as `QUEST_SHARES` tells it. */
const kindShare = (kind: string | undefined): number => (kind === undefined ? 1 : kind === BASE_ZOMBIE ? QUEST_SHARES.baseKind : QUEST_SHARES.variantKind)

const zoneShare = (zone: ZoneKind | undefined): number => (zone === undefined ? 1 : QUEST_SHARES.zone)

const weaponShare = (weapon: string | undefined): number => (weapon === undefined ? 1 : QUEST_SHARES.weapon)

const ALL_TIERS: readonly QuestTier[] = ["easy", "medium", "hard"]

/** A quest of kills, its share the product of what it names. */
const kills = (parts: (string | undefined)[], share: number): Quest => ({
  id: ["kills", ...parts.map((part) => part ?? "-")].join(":"),
  kind: "kills",
  tiers: ALL_TIERS,
  ...(parts[0] ? { zombie: parts[0] } : {}),
  ...(parts[1] ? { weapon: parts[1] } : {}),
  ...(parts[2] ? { zone: parts[2] as ZoneKind } : {}),
  share,
})

/** A quest of critical kills with a family, in a quarter or anywhere. */
const critical = (family: WeaponFamily, zone?: ZoneKind): Quest => ({
  id: ["critical", family, zone].filter(Boolean).join(":"),
  kind: "critical-kills",
  tiers: ALL_TIERS,
  family,
  ...(zone && { zone }),
  share: QUEST_SHARES.critical * (zone ? QUEST_SHARES.zone : 1),
})

const waveFamily = (family: WeaponFamily, difficulty: DifficultyId): Quest => ({
  id: `wave-family:${family}:${difficulty}`,
  kind: "wave-family",
  tiers: ALL_TIERS,
  family,
  difficulty,
  share: QUEST_SHARES.family,
})

const waveTuned = (stat: TuneStat, difficulty: DifficultyId): Quest => ({
  id: `wave-tuned:${stat}:${difficulty}`,
  kind: "wave-tuned",
  tiers: ALL_TIERS,
  stat,
  difficulty,
  share: 1,
})

const tuneLevel = (stat: TuneStat, level: number): Quest => ({
  id: `tune:${stat}:${level}`,
  kind: "tune-level",
  tiers: [tuneTier(level)],
  stat,
  level,
  share: 1,
})

const MODELS: Readonly<Record<string, readonly Quest[]>> = {
  // A wave holds one gilded body: a quest naming it with more would ask for the impossible.
  "kills-zombie-weapon-zone": QUEST_ZOMBIES.filter((kind) => kind !== GOLD_ZOMBIE_KIND).flatMap((zombie) =>
    QUEST_WEAPONS.flatMap((weapon) => ZONE_KINDS.map((zone) => kills([zombie, weapon, zone], kindShare(zombie) * weaponShare(weapon) * zoneShare(zone)))),
  ),
  "kills-zombie-weapon": QUEST_ZOMBIES.filter((kind) => kind !== GOLD_ZOMBIE_KIND).flatMap((zombie) =>
    QUEST_WEAPONS.map((weapon) => kills([zombie, weapon], kindShare(zombie) * weaponShare(weapon))),
  ),
  "kills-zombie": QUEST_ZOMBIES.map((zombie) => kills([zombie], kindShare(zombie))),
  "kills-weapon-zone": QUEST_WEAPONS.flatMap((weapon) => ZONE_KINDS.map((zone) => kills([undefined, weapon, zone], weaponShare(weapon) * zoneShare(zone)))),
  "kills-weapon": QUEST_WEAPONS.map((weapon) => kills([undefined, weapon], weaponShare(weapon))),
  "critical-family": Object.keys(FAMILIES).map((family) => critical(family as WeaponFamily)),
  "critical-family-zone": Object.keys(FAMILIES).flatMap((family) => ZONE_KINDS.map((zone) => critical(family as WeaponFamily, zone))),
  "wave-family": Object.keys(FAMILIES).flatMap((family) => DIFFICULTIES_NAMED.map((difficulty) => waveFamily(family as WeaponFamily, difficulty))),
  "wave-tuned": (Object.keys(TUNES) as TuneStat[]).flatMap((stat) => DIFFICULTIES_NAMED.map((difficulty) => waveTuned(stat, difficulty))),
  "tune-level": (Object.keys(TUNES) as TuneStat[]).flatMap((stat) => Array.from({ length: TUNE_LEVELS }, (_, level) => tuneLevel(stat, level + 1))),
}

/** The quests of a model, by the name of the model. */
export const QUEST_MODELS: Readonly<Record<string, readonly Quest[]>> = MODELS

/** Every quest of the bank, the models in a row. */
export const QUEST_BANK: readonly Quest[] = Object.values(MODELS).flat()

/** Every quest by id. */
export const QUESTS_BY_ID: ReadonlyMap<string, Quest> = new Map(QUEST_BANK.map((quest) => [quest.id, quest]))

/** Every kind of quest the bank holds. */
export const QUEST_KINDS: readonly QuestKind[] = [...new Set(QUEST_BANK.map(({ kind }) => kind))]

/** The number of a model: what the test compares to the product of its conditions. */
export const modelSize = (model: string): number => MODELS[model]?.length ?? 0
