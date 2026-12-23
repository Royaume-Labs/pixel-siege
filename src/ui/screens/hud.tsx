import { CompassBar } from '../components/compass-bar.tsx'
import { Crosshair } from '../components/crosshair.tsx'
import { Hotbar } from '../components/hotbar.tsx'
import { Minimap } from '../components/minimap.tsx'
import { Panel } from '../components/panel.tsx'
import { ObjectivesPanel } from '../components/objectives-panel.tsx'
import { Vitals } from '../components/vitals.tsx'
import { WaveStatus } from '../components/wave-status.tsx'
import { WeaponPanel } from '../components/weapon-panel.tsx'

const LAUNCHER_PROMPTS = Object.freeze({
  ready: 'F : lancer un missile',
  liftoff: 'Décollage',
  flight: 'Missile en vol',
})

function launcherPrompt({ phase, rearmSeconds }) {
  return LAUNCHER_PROMPTS[phase] ?? `Rechargement : ${rearmSeconds} s`
}

/**
 * In-game HUD overlay. Renders a read-only HUD snapshot; it never mutates the
 * snapshot or calls the game. The overlay does not block pointer input.
 *
 * @param {{ snapshot: object }} props Shape: see `hud-placeholder-snapshot.js`.
 */
export function Hud({ snapshot }: { snapshot: object }) {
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
      <Minimap
        heading={heading}
        {...minimap}
        position={snapshot.position}
        launcher={snapshot.launcher}
      />
      {snapshot.launcher?.inRange && (
        <Panel as="p" className="hud__prompt" role="status">
          {launcherPrompt(snapshot.launcher)}
        </Panel>
      )}
      {snapshot.dead && (
        <p className="hud__death" role="status">
          VOUS ÊTES MORT
        </p>
      )}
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
