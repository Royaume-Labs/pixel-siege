import { canWear, rarityOfPiece, WARDROBE_RARITIES } from '../../game/data/wardrobe.ts'
import type { Look } from '../hooks/use-wardrobe.ts'

const RANK = Object.keys(WARDROBE_RARITIES)
const AT = Object.fromEntries(RANK.map((rarity, at) => [rarity, at]))

/**
 * The pieces of a slot as the player sees them: the default one, then the
 * owned ones, then the others by rarity; each group by name.
 */
export function sortPieces<
  T extends {
    id: string
    name: string
  },
>(
  pieces: readonly T[],
  {
    slot,
    defaults,
    owned,
  }: {
    slot: string
    defaults: Look
    owned: ReadonlySet<string>
  },
): T[] {
  const group = ({ id }: T) => (id === defaults[slot] ? 0 : canWear(id, owned) ? 1 : 2)
  const rarity = ({ id }: T) => AT[rarityOfPiece(id) ?? 'common']!

  return [...pieces].sort((a, b) => group(a) - group(b) || rarity(a) - rarity(b) || a.name.localeCompare(b.name, 'fr'))
}
