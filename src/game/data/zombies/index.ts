import { deepFreeze } from '../../../shared/utils/deep-freeze.ts'
import { ARMORED_ZOMBIE } from './armored.ts'
import { MUTANT_ZOMBIE } from './mutant.ts'
import { RUNNER_ZOMBIE } from './runner.ts'
import { STANDARD_ZOMBIE } from './standard.ts'
import type { ZombieSpec } from './zombie-spec.ts'

export type { ZombieAttack, ZombieSpec } from './zombie-spec.ts'

/** Keyed by enemy kind, which is also the name of the model file. */
export const ZOMBIES = deepFreeze({
  'zombie-standard': STANDARD_ZOMBIE,
  'zombie-runner': RUNNER_ZOMBIE,
  'zombie-armored': ARMORED_ZOMBIE,
  'zombie-mutant': MUTANT_ZOMBIE,
}) satisfies Readonly<Record<string, ZombieSpec>>

export type ZombieKind = keyof typeof ZOMBIES
