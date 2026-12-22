import { VitalRow } from './vital-row.jsx'

/**
 * Health and armour bars with their numeric values, at the bottom left.
 *
 * @param {{
 *   health: { current: number, max: number },
 *   armor: { current: number, max: number },
 * }} props
 */
export function Vitals({ health, armor }) {
  return (
    <section className="vitals" aria-label="Vitalité">
      <VitalRow
        icon="health"
        label="Santé"
        className="vital-row--health"
        current={health.current}
        max={health.max}
      />
      <VitalRow
        icon="shield"
        label="Armure"
        className="vital-row--armor"
        current={armor.current}
        max={armor.max}
      />
    </section>
  )
}
