import { formatAmmo } from '../screens/hud-format.js'

/**
 * Equipped weapon: name, rarity and type, ammunition counter, at the bottom
 * right.
 *
 * @param {{
 *   name: string,
 *   type: string,
 *   rarity: { name: string, color: string },
 *   magazine?: number,
 *   reserve?: number,
 * }} props Melee weapons have no `magazine`: the counter is hidden.
 */
export function WeaponPanel({ name, type, rarity, magazine, reserve }) {
  return (
    <section className="weapon-panel" aria-label={name}>
      <span className="weapon-panel__name">{name}</span>
      <span className="weapon-panel__rarity" style={{ color: rarity.color }}>
        {rarity.name} · {type}
      </span>
      {magazine !== undefined && (
        <span className="weapon-panel__ammo">
          {formatAmmo(magazine, reserve)}
        </span>
      )}
    </section>
  )
}
