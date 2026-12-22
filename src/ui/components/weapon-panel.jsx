import { formatAmmo } from '../screens/hud-format.js'
import { SvgIcon } from './svg-icon.jsx'

/**
 * Equipped weapon: icon, name, ammunition counter and fire mode, at the
 * bottom right.
 *
 * @param {{
 *   name: string,
 *   icon: string,
 *   magazine: number,
 *   reserve: number,
 *   fireMode: string,
 * }} props
 */
export function WeaponPanel({ name, icon, magazine, reserve, fireMode }) {
  return (
    <section className="weapon-panel" aria-label={name}>
      <div className="weapon-panel__icon">
        <SvgIcon name={icon} />
      </div>
      <div className="weapon-panel__details">
        <span className="weapon-panel__name">{name}</span>
        <span className="weapon-panel__ammo">
          {formatAmmo(magazine, reserve)}
        </span>
        <span className="weapon-panel__fire-mode">
          {fireMode}
          <SvgIcon name="bullets" className="weapon-panel__fire-icon" />
        </span>
      </div>
    </section>
  )
}
