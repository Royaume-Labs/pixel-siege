import type { HudLauncher, HudSnapshot } from './hud-types.ts'
import { RoyIcon } from '../components/roy-icon.tsx'
import type { CSSProperties } from 'react'
import { formatNumber } from './hud-format.ts'
import { DEFAULT_SETTINGS } from '../../shared/constants/settings.ts'
import type { HudSettings } from '../../shared/types/settings.ts'
import { BossBar } from '../components/boss-bar.tsx'
import { CompassBar } from '../components/compass-bar.tsx'
import { DamageOverlay } from '../components/damage-overlay.tsx'
import { Crosshair } from '../components/crosshair.tsx'
import { Hotbar } from '../components/hotbar.tsx'
import { InteractPrompt } from '../components/interact-prompt.tsx'
import { LifeStatus } from '../components/life-status.tsx'
import { StreakGauge } from '../components/streak-gauge.tsx'
import { Minimap } from '../components/minimap.tsx'
import { ObjectivesPanel } from '../components/objectives-panel.tsx'
import { Vitals } from '../components/vitals.tsx'
import { WaveAnnouncement } from '../components/wave-announcement.tsx'
import { WaveStatus } from '../components/wave-status.tsx'
import { WeaponPanel } from '../components/weapon-panel.tsx'

const LAUNCHER_PROMPTS: Readonly<
  Partial<Record<HudLauncher['phase'], string>>
> = Object.freeze({
  ready: 'lancer un missile',
  liftoff: 'Décollage',
  flight: 'Missile en vol',
})

function launcherPrompt({ phase, rearmSeconds }: HudLauncher) {
  return LAUNCHER_PROMPTS[phase] ?? `Rechargement : ${rearmSeconds} s`
}

const MACHINE_GOODS = {
  weapon: 'une arme',
  ammo: 'des munitions',
  shield: 'un bouclier',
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
  settings?: Readonly<HudSettings>
  /** Name of the key that picks up, opens and launches. */
  interactKey?: string
  streakKey?: string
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
  settings = DEFAULT_SETTINGS.hud,
  interactKey = 'F',
  streakKey = 'X',
  fps,
  onSelectWeapon,
}: HudProps) {
  const { heading, run, objectives, vitals, abilities, weapons, minimap } =
    snapshot
  const equipped = weapons.items[weapons.activeSlot]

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
      <DamageOverlay hurt={snapshot.hurt ?? 0} health={vitals.health} />
      {fps !== undefined && <p className="hud__fps">{Math.round(fps)} IPS</p>}
      <div className="hud__top-left">
        {run && <WaveStatus {...run} />}
        {snapshot.credits != null && (
          <p className="hud__credits">
            {snapshot.roy && <RoyIcon />}
            {formatNumber(snapshot.credits)}{' '}
            <small>{snapshot.roy ? 'ROY' : 'CRÉDITS'}</small>
          </p>
        )}
        {objectives.length > 0 && <ObjectivesPanel tasks={objectives} />}
      </div>
      {settings.compass && <CompassBar heading={heading} />}
      {snapshot.boss && <BossBar {...snapshot.boss} />}
      {snapshot.announcement && (
        <WaveAnnouncement
          key={snapshot.announcement.wave}
          {...snapshot.announcement}
        />
      )}
      {settings.minimap && (
        <Minimap
          heading={heading}
          {...minimap}
          position={snapshot.position}
          launcher={snapshot.launcher}
        />
      )}
      {snapshot.launcher?.inRange ? (
        <InteractPrompt
          keyName={
            snapshot.launcher.phase === 'ready' ? interactKey : undefined
          }
          label={launcherPrompt(snapshot.launcher)}
        />
      ) : snapshot.machine ? (
        <InteractPrompt
          keyName={interactKey}
          label={`acheter ${MACHINE_GOODS[snapshot.machine.kind]}`}
          detail={`${snapshot.machine.price} ${snapshot.roy ? 'ROY' : 'crédits'}`}
        />
      ) : snapshot.crateInReach ? (
        <InteractPrompt
          keyName={interactKey}
          label="récupérer"
          detail="la livraison"
        />
      ) : snapshot.upgrade ? (
        <InteractPrompt
          keyName={interactKey}
          label="ouvrir"
          detail="amélioration d'armes"
        />
      ) : snapshot.order ? (
        <InteractPrompt
          keyName={interactKey}
          label="ouvrir"
          detail="commande par drone"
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
        health={vitals.health}
        shield={vitals.shield}
        guard={vitals.guard}
        abilities={abilities}
      />
      {run && snapshot.streak && (
        <StreakGauge {...snapshot.streak} keyName={streakKey} />
      )}
      {run && snapshot.life && <LifeStatus {...snapshot.life} />}
      <Hotbar
        items={weapons.items}
        activeSlot={weapons.activeSlot}
        onSelect={onSelectWeapon}
      />
      {equipped && <WeaponPanel {...equipped} />}
      {settings.crosshair !== 'none' && (
        <Crosshair spread={snapshot.crosshair.spread} />
      )}
    </div>
  )
}
