import { ZOMBIES, type ZombieKind } from "@/game/data/zombies/index"
import { zombieSheet as sheetOf } from "@/game/data/zombies/sheet"
import { MAX_HIT_SHARE } from "@/game/data/zombies/spawn-rules"

export { MAX_HIT_SHARE }

/** The fighting figures of a zombie at a wave, from what the game really uses: normal difficulty, one player. */
export const zombieSheet = (kind: ZombieKind, wave = 1) => sheetOf(kind, wave)

export type ZombieSheet = ReturnType<typeof zombieSheet>

/** Whether `id` names a zombie the game holds a sheet of. */
export const isZombieKind = (id: string): id is ZombieKind => Object.hasOwn(ZOMBIES, id)
