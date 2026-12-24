/*
 * How each monster enters the world. The duration is gameplay (the monster
 * does not move meanwhile); the animation itself belongs to the render layer.
 */
import { deepFreeze } from '../../shared/utils/deep-freeze.ts'
import { MEGA_BOSSES } from './mega-bosses.ts'

export type SpawnStyle =
  | 'ground'
  | 'portal'
  | 'rift'
  | 'web'
  | 'sky-drop'
  | 'beam'
  | 'swoop'
  | 'smoke'
  | 'burrow'
  | 'splash'
  | 'leap'
  | 'lightning'

/** Seconds before the monster acts, per style. */
export const SPAWN_DURATIONS: Readonly<Record<SpawnStyle, number>> = deepFreeze(
  {
    ground: 1.8,
    portal: 1.8,
    rift: 1.3,
    web: 1.8,
    'sky-drop': 1.4,
    beam: 1.6,
    swoop: 1.4,
    smoke: 1.5,
    burrow: 1.2,
    splash: 1.4,
    leap: 1.1,
    lightning: 2.6,
  },
)

/** Monsters not listed here climb out of the ground. */
const BY_STYLE: Partial<Record<SpawnStyle, string>> = {
  portal:
    'spitter burning-one electric-one radiant-one necromancer frozen-one ' +
    'screamer spine-thrower splitter rogue-surgeon',
  rift:
    'soldier-husk scavenger raider-rifleman raider-shotgunner raider-captain ' +
    'riot-officer shield-raider sniper grenadier flamethrower-raider ' +
    'molotov-thrower guard-dog-handler medic-raider',
  web: 'spiderling giant-spider brood-mother-spawn',
  'sky-drop':
    'brute hulk bear silverback reef-brute charger astronaut pilot war-mech ' +
    'knight-husk shell-back',
  beam:
    'repair-bot saw-bot security-robot sentry-turret gun-walker ' +
    'hazmat-walker mortar-unit crawler-mine',
  swoop:
    'drone scout-drone bomber-drone vulture giant-wasp bat-swarm crow-flock ' +
    'jellyfish-floater sky-reaper-spawn',
  smoke: 'smoke-wraith shadow stalker wailing-bride mimic',
  burrow:
    'crawler sand-burrower giant-centipede snake scorpion dune-crawler ' +
    'rat-swarm cactus-walker crystal-husk',
  splash:
    'drowned-one diver shark-walker giant-crab giant-toad tide-caller ' +
    'acid-spewer splitling tongue-lasher',
  leap: 'hound alpha-hound boar leaper plague-stag',
}

/** Style of the monsters that have their own. */
export const SPAWN_STYLE_BY_KIND: Readonly<Record<string, SpawnStyle>> =
  deepFreeze(
    Object.fromEntries([
      ...Object.entries(BY_STYLE).flatMap(([style, kinds]) =>
        kinds.split(' ').map((kind) => [kind, style as SpawnStyle]),
      ),
      ...Object.keys(MEGA_BOSSES).map((kind) => [kind, 'lightning']),
    ]),
  )

export function spawnStyleOf(kind: string): SpawnStyle {
  return SPAWN_STYLE_BY_KIND[kind] ?? 'ground'
}
