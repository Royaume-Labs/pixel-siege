import type { HudAbility, HudVitals } from '../screens/hud-types.ts'
import { AbilityBar } from './ability-bar.tsx'
import { VitalRow } from './vital-row.tsx'
import { HealthBar } from './health-bar.tsx'

export interface VitalsProps {
  health: HudVitals['health']
  shield: HudVitals['shield']
  guard?: number
  abilities: HudAbility[]
}

/**
 * Health, shield and abilities, at the bottom left.
 *
 * `shield.charge` goes from 0 to 1.
 */
export function Vitals({ health, shield, guard = 0, abilities }: VitalsProps) {
  return (
    <section className="vitals" aria-label="Vitalité">
      <HealthBar health={health} guard={guard} />
      {shield && (
        <VitalRow
          icon="shield"
          label="Bouclier"
          tone={shield.cooldown > 0 ? 'recharging' : 'shield'}
          text={getShieldText(shield)}
          current={shield.charge}
          max={1}
        />
      )}
      <AbilityBar abilities={abilities} />
    </section>
  )
}

function getShieldText({ active, cooldown }: NonNullable<HudVitals['shield']>) {
  if (active) return 'ACTIF'
  if (cooldown > 0) return `${cooldown.toFixed(1)}s`
  return 'PRÊT'
}
