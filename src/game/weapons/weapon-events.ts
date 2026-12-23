/**
 * Facts emitted by the combat layer on the EventBus. Every payload is a plain
 * read-only object; listeners (FX, audio, HUD bridge, progression) read it and
 * never mutate it.
 */
export const WEAPON_EVENTS = Object.freeze({
  /** A shot was fired. `{ player, weaponId, rarity, hit, killed, beams, particles, sfx }` */
  FIRED: 'weapon-fired',
  /** A reload started. `{ player, weaponId, duration }` */
  RELOAD_STARTED: 'weapon-reload-started',
  /** A reload finished. `{ player, weaponId }` */
  RELOAD_FINISHED: 'weapon-reload-finished',
  /** The equipped weapon changed. `{ player, weaponId, index, silent }` */
  SWITCHED: 'weapon-switched',
  /** The trigger was pulled without available ammunition. `{ player, weaponId, outOfAmmo }` */
  EMPTY: 'weapon-empty',
  /** A projectile collided or expired. `{ weaponId, point, target }` */
  PROJECTILE_IMPACTED: 'weapon-projectile-impacted',
  /** An explosion ran. `{ x, y, z, radius, source, hits, playerHit }` */
  EXPLOSION: 'explosion',
  /** A status effect was applied. `{ target, statusId, state }` */
  STATUS_APPLIED: 'status-applied',
  /** A status effect expired or was removed. `{ target, statusId }` */
  STATUS_REMOVED: 'status-removed',
})
