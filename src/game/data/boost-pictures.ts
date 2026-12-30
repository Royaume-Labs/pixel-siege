/*
 * The pictures of the XP boosts: one a boost under `public/`, the ones
 * `tools/cosmetics/import-cosmetics.ts` took from the delivery. A boost it
 * refused, or the delivery lacks, has none: the interface does without.
 */
import taken from "@/game/data/boost-pictures.json" with { type: "json" }

const TAKEN: ReadonlySet<string> = new Set(taken)

/** Where the picture of a boost is served; `undefined` for a boost the game has none for. */
export const boostPicture = (id: string): string | undefined => (TAKEN.has(id) ? `/assets/pictures/boosts/${id}.png` : undefined)
