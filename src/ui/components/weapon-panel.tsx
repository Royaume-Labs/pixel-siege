import type { HudWeapon } from '../screens/hud-types.ts'
import { formatNumber } from '../screens/hud-format.ts'
import { HudFrame } from './hud-frame.tsx'

const SHAPE =
  '57,6 985,6 995,30 1010,30 1020,53 1020,248 997,263 975,300 300,300 260,258 85,258 65,281 35,281 25,253 0,248 0,53 25,40 35,23'

export type WeaponPanelProps = Omit<HudWeapon, 'model'> & {
  /** Slug of its silhouette. */
  model?: string
}

/**
 * Equipped weapon: white silhouette, ammunition and name, at the bottom right.
 *
 * Melee weapons have no `magazine`: the counter is hidden.
 */
export function WeaponPanel({
  name,
  model,
  magazine,
  reserve,
}: WeaponPanelProps) {
  return (
    <HudFrame
      as="section"
      className="weapon-panel"
      shape={SHAPE}
      size={[1020, 300]}
      aria-label={name}
    >
      {model && (
        <img
          className="weapon-panel__silhouette"
          src={`/assets/models/weapons/previews/icons/${model}.png`}
          alt=""
        />
      )}
      {magazine !== undefined && (
        <p className="weapon-panel__ammo">
          <span className="weapon-panel__magazine">
            {formatNumber(magazine)}
          </span>
          <span className="weapon-panel__bar"> / </span>
          <span>{formatNumber(reserve!)}</span>
        </p>
      )}
      <p className="weapon-panel__name">{name}</p>
    </HudFrame>
  )
}
