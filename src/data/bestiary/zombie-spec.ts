import type { ZombieAttack } from "@/types/bestiary"

/** A blow with what the game gives every blow, unless its line says otherwise. */
export const blow = (clip: string, duration: number, extra: Partial<ZombieAttack> = {}): ZombieAttack => ({
  clip,
  duration,
  damage: 1,
  push: 0.5,
  launch: 0,
  reach: 0,
  ...extra,
})
