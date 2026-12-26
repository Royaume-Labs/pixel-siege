import type { ZombieKind } from '../../../data/zombies/index.ts'
import type { EnemyOptions } from '../enemy.ts'
import { ArmoredZombie } from './armored-zombie.ts'
import { MutantZombie } from './mutant-zombie.ts'
import { RunnerZombie } from './runner-zombie.ts'
import { StandardZombie } from './standard-zombie.ts'
import type { Zombie } from './zombie.ts'

export { Zombie } from './zombie.ts'

export const ZOMBIE_CLASSES: Readonly<
  Record<ZombieKind, new (options: EnemyOptions) => Zombie>
> = Object.freeze({
  'zombie-standard': StandardZombie,
  'zombie-runner': RunnerZombie,
  'zombie-armored': ArmoredZombie,
  'zombie-mutant': MutantZombie,
})
