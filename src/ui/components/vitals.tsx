import type { HudAbility, HudVitals } from '../screens/hud-types.ts'
import { formatNumber, getHealthTone } from '../screens/hud-format.ts'
import { AbilityBar } from './ability-bar.tsx'
import { VitalRow } from './vital-row.tsx'

export interface VitalsProps {
  health: HudVitals['health']
  shield: HudVitals['shield']
  abilities: HudAbility[]
}

/**
 * Health, shield and abilities, at the bottom left.
 *
 * `shield.charge` goes from 0 to 1.
 */
export function Vitals({ health, shield, abilities }: VitalsProps) {
  return (
    <section className="vitals" aria-label="Vitalité">
      <VitalRow
        icon="heart"
        label="Santé"
        tone={getHealthTone(health.current, health.max)}
        text={`${formatNumber(health.current)} / ${formatNumber(health.max)}`}
        current={health.current}
        max={health.max}
      />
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
