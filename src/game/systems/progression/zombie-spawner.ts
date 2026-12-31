import { ZOMBIE_FAMILIES, ZOMBIE_ROSTER, type RosterEntry } from "@/game/data/zombies/roster"
import { BASE_ZOMBIE, SPAWN_RULES } from "@/game/data/zombies/spawn-rules"
import { GOLD_ZOMBIE_KIND } from "@/game/data/zombies/gold"
import { ZOMBIES } from "@/game/data/zombies/index"
import { BOSS } from "@/game/data/boss"
import { WAVES } from "@/game/data/waves"
import type { Draw } from "@/game/systems/progression/loot-rolls"

const isModelled = (id: string) => Object.hasOwn(ZOMBIES, id)

/** Variants a wave may draw: unlocked by then, and modelled. */
export const unlockedVariants = (wave: number): RosterEntry[] => {
  return ZOMBIE_ROSTER.filter(({ id, unlockWave }) => id !== BASE_ZOMBIE && unlockWave <= wave && isModelled(id))
}

/** Every kind a wave may bring, before the draws say which: what the views load ahead of the break. */
export const kindsOfWave = (wave: number): string[] => {
  const kinds = [BASE_ZOMBIE, ...unlockedVariants(wave).map(({ id }) => id)]

  if (wave < WAVES.total && wave % SPAWN_RULES.goldEvery === 0) kinds.push(GOLD_ZOMBIE_KIND)
  if (wave >= WAVES.total) kinds.push(BOSS.king, BOSS.tiger)
  return kinds
}

const weightOf = ({ id, family, unlockWave }: RosterEntry, wave: number, previous: ReadonlySet<string>) => {
  const heavy = (ZOMBIES as Record<string, { heavy?: boolean }>)[id]?.heavy
  const ramp = heavy ? Math.min(1, 0.5 + (wave - unlockWave) / SPAWN_RULES.heavyRampWaves / 2) : 1
  const repeat = previous.has(id) ? SPAWN_RULES.repeatWeight : 1
  return ZOMBIE_FAMILIES[family].weight * ramp * repeat
}

const drawIndex = (weights: readonly number[], random: Draw) => {
  let draw = random() * weights.reduce((sum, weight) => sum + weight, 0)
  const index = weights.findIndex((weight) => (draw -= weight) < 0)
  return index < 0 ? weights.length - 1 : index
}

/** The different variants of one wave. */
export const pickVariants = (wave: number, random: Draw, previous: ReadonlySet<string> = new Set()) => {
  const { min, max } = SPAWN_RULES.variety.findLast(({ fromWave }) => wave >= fromWave)!
  const count = min + Math.floor(random() * (max - min + 1))
  const pool = unlockedVariants(wave)
  const picked: string[] = []

  while (picked.length < count && pool.length > 0) {
    const weights = pool.map((entry) => weightOf(entry, wave, previous))
    picked.push(pool.splice(drawIndex(weights, random), 1)[0]!.id)
  }

  return picked
}

/** One gilded body every `goldEvery` waves, taking the place of a variant. */
const gild = (wave: number, queue: string[], random: Draw) => {
  if (wave >= WAVES.total || wave % SPAWN_RULES.goldEvery !== 0) return

  const others: number[] = []
  queue.forEach((kind, index) => {
    if (kind !== BASE_ZOMBIE) others.push(index)
  })

  const variant = others[Math.floor(random() * others.length)] ?? queue.findIndex((kind) => kind === BASE_ZOMBIE)

  if (variant >= 0) queue[variant] = GOLD_ZOMBIE_KIND
}

/** Kinds of one wave of `total` zombies, in spawn order. */
export const composeWave = (wave: number, total: number, random: Draw, previous: ReadonlySet<string> = new Set()) => {
  const variants = pickVariants(wave, random, previous)
  const share = variants.length ? Math.round(total * SPAWN_RULES.variantShare) : 0
  const queue: string[] = []

  for (let i = 0; i < share; i++) {
    // One of each first, as long as there is room, then rolled.
    queue.push(variants[i] ?? variants[Math.floor(random() * variants.length)]!)
  }

  while (queue.length < total) queue.push(BASE_ZOMBIE)

  for (let i = queue.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[queue[i], queue[j]] = [queue[j]!, queue[i]!]
  }

  gild(wave, queue, random)

  return queue
}
