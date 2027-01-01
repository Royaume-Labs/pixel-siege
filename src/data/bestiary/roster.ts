import { KING_WAVE } from "@/game/data/boss"
import { ZOMBIES } from "@/game/data/zombies/index"
import { ZOMBIE_FAMILIES as FAMILIES_OF_GAME, ZOMBIE_ROSTER as VARIANTS, type ZombieFamilyId } from "@/game/data/zombies/roster"
import { WAVES } from "@/game/data/waves"
import type { RosterEntry, ZombieFamily } from "@/types/bestiary"

/**
 * The tone the interface draws a family in. The game gives each family a
 * colour, for its own drawings, never a tone of the interface: these are the
 * interface's own.
 */
const TONE: Readonly<Record<ZombieFamilyId, ZombieFamily["tone"]>> = {
  base: "common",
  mutation: "uncommon",
  elemental: "rare",
  advanced: "epic",
  extreme: "legendary",
  exceptional: "exclusive",
  royal: "roy",
}

const family = (id: ZombieFamilyId): ZombieFamily => ({ category: FAMILIES_OF_GAME[id].category, rarity: FAMILIES_OF_GAME[id].rarity, tone: TONE[id] })

/** The families of the bestiary: what the game calls the kind of a zombie and its rarity, in the tone the interface draws it. */
export const ZOMBIE_FAMILIES: Readonly<Record<ZombieFamilyId, ZombieFamily>> = {
  base: family("base"),
  mutation: family("mutation"),
  elemental: family("elemental"),
  advanced: family("advanced"),
  extreme: family("extreme"),
  exceptional: family("exceptional"),
  royal: family("royal"),
}

/**
 * The bosses of the king's wave, in the order they come up: they stand on
 * their seats at the last wave of a run, never come out of the ground. The
 * game's roster keeps the variants a wave draws and leaves them out; the
 * browser's bestiary counts a boss like any zombie met, so they are listed
 * here. It holds no family for a boss: they are filed under the royal one,
 * the treasure of the kingdom, which never joins the random draw either.
 */
const BOSSES: readonly RosterEntry[] = KING_WAVE.flatMap((id) => {
  const sheet = Object.entries(ZOMBIES).find(([kind]) => kind === id)?.[1]
  return sheet ? [{ id, name: sheet.label, family: "royal", unlockWave: WAVES.total }] : []
})

/** Every variant of the survival mode, by family, in the order the waves unlock them, then the bosses of the king's wave. */
export const ZOMBIE_ROSTER: readonly RosterEntry[] = [...VARIANTS, ...BOSSES]
