import { deepFreeze } from "@/shared/utils/deep-freeze"

/** Tuning shared by every enemy behaviour. */
export const ENEMY_TUNING = deepFreeze({
  /** Spawn animation time; the enemy does not act meanwhile, but is shot all the same. */
  spawnTime: 1.8,
  hpPerWave: 0.07,
  speedPerWave: 0.012,
  /** Waves of growth after which health and speed stop rising. */
  maxHpSteps: 39,
  maxSpeedSteps: 14,
  /** Turn rate towards the player, in radians per second. */
  turnRate: 6,
  /** Melee reach beyond the enemy radius. */
  meleeReach: 0.9,
  /**
   * Closest a body and a player stand, beyond the body radius. Nearer, it fills
   * the view. Under `meleeReach`, so its blows still land.
   */
  playerGap: 0.8,
  /** How far past its reach a blow already swung still catches a runner. */
  strikeGrace: 0.6,
  /**
   * Running into a melee body costs this share of its blow, when it has not
   * landed one for `touchCooldown` seconds.
   */
  touchShare: 0.5,
  touchCooldown: 1.2,
  meleeCooldown: 1.15,
  heavyMeleeCooldown: 1.6,
  meleePush: 1.2,
  heavyMeleePush: 3.2,
  /** Sight distance. */
  sightDistance: 60,
  /** Height of the eyes above the feet, as a fraction of the body height. */
  eyeRatio: 0.62,
  /** Height aimed at above the player's feet. */
  aimHeight: 1.2,
  separationMargin: 0.15,
  separationForce: 6,
  avoidTime: 1.3,
  stuckTime: 0.18,
  worldMargin: 1.5,
  /**
   * Seconds a zombie pushes on the world, or slides along it, without getting
   * `relocateProgress` metres closer to a player, before it is brought back.
   * Seconds spent free undo them.
   */
  stuckRelocate: 8,
  /** Metres closer to a player that count as getting somewhere. */
  relocateProgress: 3,
  /**
   * Beyond this distance of every living player a zombie is left behind. The
   * reach of its own sight (`sightDistance`): past it, it walks at a player
   * it cannot see.
   */
  relocateDistance: 60,
  /** Seconds spent that far before a zombie is brought back. */
  farRelocate: 6,
  /**
   * Seconds a zombie stays within `stillRadius` metres of where it stood, a
   * player out of its reach and beyond the ring it would come up in, before
   * it is brought back: whatever it does at a wall, pushing, sidestepping or
   * turning, nobody waits there. Nearer, it waits its turn behind the others.
   */
  stillRelocate: 6,
  stillRadius: 1,
  /**
   * Seconds without getting `relocateProgress` metres closer to a player,
   * beyond a blow's reach and while touching the world, before a zombie is
   * brought back: one that slides along a wall towards the player and away
   * again, never reaching them, does not stay at it.
   */
  hoverRelocate: 15,
  /**
   * Seconds a zombie spends where no player comes to it, off the ground one
   * walks or behind what the map gives no way through, before it is brought back.
   */
  lostRelocate: 3,
  /** Metres over the floor under it a body stands before it counts as on a roof. */
  roofRise: 1.5,
  /**
   * Ring around the player a zombie is brought back into: nearer than where
   * waves come up, so that it is seen at once, far enough to be met.
   */
  relocateRing: { min: 12, max: 22 },
  /** Metres a brought-back zombie keeps from every player. */
  relocateKeepOff: 10,
  /** Seconds between two zombies brought back: three a second at most, so that a horde does not pop at once. */
  relocateInterval: 0.4,
  /** How long a corpse stays visible, for the presentation layer. */
  corpseTime: 1.6,
  playerInvulnerability: 0.25,
  playerHurtTime: 0.45,
})
