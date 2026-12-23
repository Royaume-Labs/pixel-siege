import type { HudWeapon } from '../screens/hud-types.ts'
import { formatAmmo } from '../screens/hud-format.ts'
import { Panel } from './panel.tsx'

export type WeaponPanelProps = Omit<HudWeapon, 'model'>

/**
 * Equipped weapon: name, rarity and type, ammunition counter, at the bottom
 * right.
 *
 * Melee weapons have no `magazine`: the counter is hidden.
 */
export function WeaponPanel({
  name,
  type,
  rarity,
  magazine,
  reserve,
}: WeaponPanelProps) {
  return (
    <Panel as="section" className="weapon-panel" aria-label={name}>
      <span className="weapon-panel__name">{name}</span>
      <span className="weapon-panel__rarity" style={{ color: rarity.color }}>
        {rarity.name} · {type}
      </span>
      {magazine !== undefined && (
        <span className="weapon-panel__ammo">
          {formatAmmo(magazine, reserve!)}
        </span>
      )}
    </Panel>
  )
}
