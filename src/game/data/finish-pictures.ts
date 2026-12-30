/*
 * The pictures of the finishes of a shot: one a finish under `public/`, the
 * ones `tools/cosmetics/import-cosmetics.ts` took from the delivery. A finish it
 * refused, or the delivery lacks, has none: the interface shows the colours
 * of that one, as it did before any picture came.
 */
import taken from "@/game/data/finish-pictures.json" with { type: "json" }

const TAKEN: ReadonlySet<string> = new Set(taken)

/** Where the picture of a finish is served; `undefined` for a finish the game has none for. */
export const finishPicture = (id: string): string | undefined => (TAKEN.has(id) ? `/assets/pictures/finishes/${id}.png` : undefined)
