/*
 * The finishes of a shot, won in the crates of the shop: what a shot leaves
 * behind it. The game keeps them once, under `src/game/data/shot-finishes.ts`.
 */
import { SHOT_FINISHES } from "@/game/data/shot-finishes"

export { SHOT_FINISHES }

/** The finishes the game has a picture of, under `/assets/pictures/finishes/`; one it lacks shows its colours. */
const PICTURED: ReadonlySet<string> = new Set(SHOT_FINISHES.map((finish) => finish.id))

/** Where the picture of a finish is served; `undefined` for a finish the game has none for. */
export const finishPicture = (id: string): string | undefined => (PICTURED.has(id) ? `/assets/pictures/finishes/${id}.png` : undefined)
