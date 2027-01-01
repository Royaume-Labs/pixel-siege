/*
 * The class of the players of before: the first time their profile is read
 * without a class they took, the kit of their last saved game becomes the
 * class of their first slot. Sent once from a browser, never again.
 */
import { SIDEARMS } from "@/game/data/sidearms"
import { weaponsAt } from "@/game/data/progression"
import type { SavedGame } from "@/shared/types/saved-game"
import { loadGame, type SaveEntry } from "@/engine/server/saved-games"
import type { AdoptedClass, Profile, ProfileAnswer } from "@/engine/server/profile"

const ADOPTED = "pixel-siege:class-adopted"

const OPEN_AT_START = weaponsAt(0)
const FIRST_SIDE = OPEN_AT_START.find((id) => SIDEARMS.has(id))!
const FIRST_MAIN = OPEN_AT_START.find((id) => !SIDEARMS.has(id))!

const bare = ({ rarity, tunes }: { rarity: number; tunes: Record<string, number> }) => rarity === 0 && !Object.keys(tunes).length

/** Whether the class of the first slot is the one every player starts with. */
const isDefaultClass = (held: NonNullable<Profile["classes"][number]>) =>
  held.main.id === FIRST_MAIN && held.side.id === FIRST_SIDE && bare(held.main) && bare(held.side)

/** The kit of a saved game as the class it adopts: the big weapon and the sidearm, `null` without both. */
export const adoptedKitOf = (game: SavedGame): AdoptedClass | null => {
  const main = game.weapons.find(({ id }) => !SIDEARMS.has(id))
  const side = game.weapons.find(({ id }) => SIDEARMS.has(id))

  if (!main || !side) return null

  return {
    main: { id: main.id, rarity: main.rarity },
    side: { id: side.id, rarity: side.rarity },
    tunes: { [main.id]: main.tunes ?? {}, [side.id]: side.tunes ?? {} },
  }
}

/** Sends the kit of the last saved game as the first class, once from this browser. */
export const adoptSavedClass = async (
  profile: Profile | null,
  savedGames: readonly SaveEntry[],
  adopt: (adopted: AdoptedClass) => Promise<ProfileAnswer | false>,
): Promise<void> => {
  // A player who changed the class of their first slot keeps it.
  const held = profile?.classes[0]

  if (!profile || (held && !isDefaultClass(held))) return
  if (typeof localStorage === "undefined" || localStorage.getItem(ADOPTED)) return

  const latest = savedGames[0]

  if (!latest) return

  const saved = await loadGame(latest.id).catch(() => null)

  const kit = saved && adoptedKitOf(saved)

  if (!kit) return

  // Written first: a page closed on the way never sends it twice.
  localStorage.setItem(ADOPTED, "1")
  // Already adopted elsewhere: the server says so with a 409, which is silent.
  await adopt(kit)
}
