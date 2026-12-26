import type { HudSnapshot } from './hud-types.ts'
import type { CSSProperties } from 'react'
import { DEFAULT_SETTINGS } from '../../shared/constants/settings.ts'
import type { HudSettings } from '../../shared/types/settings.ts'
import { BossBar } from '../components/boss-bar.tsx'
import { CompassBar } from '../components/compass-bar.tsx'
import { DamageOverlay } from '../components/damage-overlay.tsx'
import { Crosshair } from '../components/crosshair.tsx'
import { InteractPrompt } from '../components/interact-prompt.tsx'
import { LifeStatus } from '../components/life-status.tsx'
import { Minimap } from '../components/minimap.tsx'
import { SupplyCounts } from '../components/supply-counts.tsx'
import { Vitals } from '../components/vitals.tsx'
import { WaveAnnouncement } from '../components/wave-announcement.tsx'
import { WaveStatus } from '../components/wave-status.tsx'
import { WeaponPanel } from '../components/weapon-panel.tsx'

const STATION_NAMES = {
  supply: 'le ravitaillement',
  workbench: 'l’établi',
  armory: 'l’armurerie',
}

const CROSSHAIR_COLORS = {
  white: '#eaffff',
  green: '#5dff6a',
  yellow: '#ffe14d',
  cyan: '#4de8ff',
  red: '#ff5a4d',
}

export interface HudProps {
  snapshot: Readonly<HudSnapshot>
  /** Name on the player card. */
  playerName?: string
  settings?: Readonly<HudSettings>
  /** Name of the key that picks up and opens. */
  interactKey?: string
  grenadeKey?: string
  medkitKey?: string
  /** Frames per second, shown when given. */
  fps?: number
  onSelectWeapon?: (slotNumber: number) => void
}

/**
 * In-game HUD overlay. Renders a read-only HUD snapshot; it never mutates the
 * snapshot or calls the game. The overlay does not block pointer input.
 *
 * Shape: see `hud-placeholder-snapshot.ts`.
 */
export function Hud({
  snapshot,
  playerName = 'Soldat',
  settings = DEFAULT_SETTINGS.hud,
  interactKey = 'F',
  grenadeKey = 'A',
  medkitKey = 'X',
  fps,
  onSelectWeapon,
}: HudProps) {
  const { heading, run, vitals, weapons, minimap } = snapshot

  return (
    <div
      className="hud"
      style={
        {
          '--hud-scale': settings.scale / 100,
          '--crosshair-color':
            settings.crosshair === 'none'
              ? undefined
              : CROSSHAIR_COLORS[settings.crosshair],
        } as CSSProperties
      }
    >
      {snapshot.scope && (
        <img
          className="hud__scope"
          src={`/assets/ui/scope-${snapshot.scope}.png`}
          alt=""
        />
      )}
      <DamageOverlay hurt={snapshot.hurt ?? 0} health={vitals.health} />
      {fps !== undefined && <p className="hud__fps">{Math.round(fps)} IPS</p>}
      <div className="hud__top-left">
        {settings.minimap && (
          <Minimap
            heading={heading}
            {...minimap}
            zone={snapshot.zone}
          />
        )}
      </div>
      {run && <WaveStatus {...run} />}
      {settings.compass && <CompassBar heading={heading} />}
      {snapshot.boss && <BossBar {...snapshot.boss} />}
      {snapshot.announcement && (
        <WaveAnnouncement
          key={snapshot.announcement.wave}
          {...snapshot.announcement}
        />
      )}
      {snapshot.station ? (
        <InteractPrompt
          keyName={interactKey}
          label="ouvrir"
          detail={STATION_NAMES[snapshot.station.kind]}
        />
      ) : snapshot.pickup ? (
        <InteractPrompt
          keyName={interactKey}
          label={snapshot.swaps ? 'échanger' : 'ramasser'}
          detail={snapshot.pickup}
        />
      ) : (
        snapshot.chestInReach && (
          <InteractPrompt
            keyName={interactKey}
            label="ouvrir"
            detail="le coffre"
          />
        )
      )}
      {snapshot.notice && (
        <p className="hud__notice" role="status">
          {snapshot.notice}
        </p>
      )}
      {snapshot.dead && !snapshot.life && (
        <p className="hud__death" role="status">
          VOUS ÊTES MORT
        </p>
      )}
      <Vitals
        name={playerName}
        health={vitals.health}
        guard={vitals.guard}
        credits={snapshot.credits}
        winds={run ? snapshot.life?.winds : undefined}
      />
      {run && snapshot.life && <LifeStatus {...snapshot.life} />}
      <WeaponPanel {...weapons} onSelect={onSelectWeapon} />
      {snapshot.supplies && (
        <SupplyCounts
          {...snapshot.supplies}
          grenadeKey={grenadeKey}
          medkitKey={medkitKey}
        />
      )}
      {settings.crosshair !== 'none' && !snapshot.scope && <Crosshair />}
    </div>
  )
}
