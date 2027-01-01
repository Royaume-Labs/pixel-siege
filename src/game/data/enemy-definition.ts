export interface EnemyDefinition {
  /** Display name (French). */
  label: string
  /** Base health points. */
  hp: number
  /** Base movement speed. */
  speed: number
  /** Base contact damage. */
  dmg: number
  /** Collision radius. */
  radius: number
  /** Body height. */
  height: number
  /** Base score on kill. */
  score: number
  /** Hex body colour (0xRRGGBB). */
  col: number
  /** Hex eye colour (0xRRGGBB). */
  eye: number
  /** Heavy archetype flag. */
  heavy?: boolean
  /** A boss of the king's wave: asleep on its seat until a player comes near, knocked by nothing and brought nowhere. */
  boss?: boolean
}
