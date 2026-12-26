/*
 * Timings and distances of the arrival: helicopter alone, cargo plane online.
 * Times are seconds, distances metres. Model anchors are in Blockbench units.
 */
import { deepFreeze } from '../../shared/utils/deep-freeze.ts'

export type DropMode = 'solo' | 'online'

export const DROP = deepFreeze({
  /** Aerial shot and briefing before boarding. */
  opening: { first: 22, again: 10 },
  solo: { flare: 14, door: 18, green: 20, autoJump: 35 },
  online: { flare: 10, orange: 15, green: 25, autoJump: 45 },
  /** Gap between two automatic jumps. */
  autoGap: 1.5,
  /** Delay once a player left the door before the next may go. */
  doorClear: 0.4,
  standUp: 1.5,
  jumpExit: 1.2,
  freefall: 5,
  canopy: 25,
  touchdown: 1.8,
  /** Metres above ground under which the goggles and the scenery go. */
  lowAltitude: 10,
  /** Seconds between the last landing and the first wave: none to be seen. */
  wavesAfter: 0,
  altitude: 170,
  freefallDrop: 55,
  /** Flight speed of the aircraft. */
  speed: 20,
  /** How far before the zone the door opens. */
  lead: 60,
  steerSpeed: 8,
  steerRadius: 60,
  /** Spots of the line along the aisle, front first, in model units. */
  line: { front: 80, gap: 17 },
  /** Metres per second of a player going to the door. */
  run: 4,
})

export const BRIEFING: readonly string[] = deepFreeze([
  'Le royaume est tombé. Les zombies ont pris la ville et le château.',
  'Nos troupes au sol ne répondent plus depuis trois nuits.',
  'Votre escouade saute cette nuit, derrière leurs lignes.',
  'Mission : survivre, et libérer le royaume.',
])
