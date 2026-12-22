import { Crosshair } from '../components/crosshair.jsx'
import { BrandMark } from '../components/brand-mark.jsx'
import { CompassBar } from '../components/compass-bar.jsx'
import { Hotbar } from '../components/hotbar.jsx'
import { KeyLegend } from '../components/key-legend.jsx'
import { Minimap } from '../components/minimap.jsx'
import { ObjectivesPanel } from '../components/objectives-panel.jsx'
import { PlayerCard } from '../components/player-card.jsx'
import { TimeZoneBar } from '../components/time-zone-bar.jsx'
import { Vitals } from '../components/vitals.jsx'
import { WeaponPanel } from '../components/weapon-panel.jsx'

const KEY_LEGEND_ENTRIES = Object.freeze([
  { key: 'I', label: 'Inventaire' },
  { key: 'M', label: 'Carte' },
  { key: 'J', label: 'Missions' },
  { key: 'K', label: 'Construction' },
])

/**
 * In-game HUD overlay. Renders a read-only HUD snapshot; it never mutates the
 * snapshot or calls the game. The overlay does not block pointer input.
 *
 * @param {{ snapshot: object }} props Shape: see `hud-placeholder-snapshot.js`.
 */
export function Hud({ snapshot }) {
  const { compass, clock, zone, objectives, player, vitals, weapon, hotbar } =
    snapshot

  return (
    <div className="hud">
      <div className="hud__top-left">
        <BrandMark />
        <PlayerCard {...player} />
        <ObjectivesPanel {...objectives} />
      </div>
      <CompassBar heading={compass.heading} />
      <div className="hud__top-right">
        <TimeZoneBar time={clock.time} zoneName={zone.name} />
        <Minimap
          heading={compass.heading}
          zoneName={zone.name}
          time={clock.time}
          objectives={snapshot.minimap.objectives}
          enemies={snapshot.minimap.enemies}
        />
      </div>
      <KeyLegend entries={KEY_LEGEND_ENTRIES} />
      <Vitals health={vitals.health} armor={vitals.armor} />
      <Hotbar items={hotbar.items} activeSlot={hotbar.activeSlot} />
      <WeaponPanel {...weapon} />
      <Crosshair spread={snapshot.crosshair.spread} />
    </div>
  )
}
