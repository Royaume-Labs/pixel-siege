import { CompassBar } from '../components/compass-bar.jsx'
import { Crosshair } from '../components/crosshair.jsx'
import { Hotbar } from '../components/hotbar.jsx'
import { Minimap } from '../components/minimap.jsx'
import { ObjectivesPanel } from '../components/objectives-panel.jsx'
import { Vitals } from '../components/vitals.jsx'
import { WaveStatus } from '../components/wave-status.jsx'
import { WeaponPanel } from '../components/weapon-panel.jsx'

/**
 * In-game HUD overlay. Renders a read-only HUD snapshot; it never mutates the
 * snapshot or calls the game. The overlay does not block pointer input.
 *
 * @param {{ snapshot: object }} props Shape: see `hud-placeholder-snapshot.js`.
 */
export function Hud({ snapshot }) {
  const { heading, run, objectives, vitals, abilities, weapons, minimap } =
    snapshot
  const equipped = weapons.items[weapons.activeSlot]

  return (
    <div className="hud">
      <div className="hud__top-left">
        <WaveStatus {...run} />
        <ObjectivesPanel tasks={objectives} />
      </div>
      <CompassBar heading={heading} />
      <Minimap heading={heading} {...minimap} />
      <Vitals
        health={vitals.health}
        shield={vitals.shield}
        abilities={abilities}
      />
      <Hotbar items={weapons.items} activeSlot={weapons.activeSlot} />
      {equipped && <WeaponPanel {...equipped} />}
      <Crosshair spread={snapshot.crosshair.spread} />
    </div>
  )
}
