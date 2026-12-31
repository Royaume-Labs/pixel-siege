import type { HudSnapshot } from "@/ui/screens/hud-types"
import type { CSSProperties } from "react"
import { DEFAULT_SETTINGS } from "@/shared/constants/settings"
import type { HudSettings } from "@/shared/types/settings"
import { BossBar } from "@/ui/components/boss-bar"
import { BoostBadge, type BoostBadgeProps } from "@/ui/components/boost-badge"
import { CompassBar } from "@/ui/components/compass-bar"
import { DamageOverlay } from "@/ui/components/damage-overlay"
import { Crosshair } from "@/ui/components/crosshair"
import { FullMap } from "@/ui/components/full-map"
import { InteractPrompt } from "@/ui/components/interact-prompt"
import { LifeStatus } from "@/ui/components/life-status"
import { Minimap } from "@/ui/components/minimap"
import { PlayersList, type ListedPlayer } from "@/ui/components/players-list"
import { SupplyCounts } from "@/ui/components/supply-counts"
import { Vitals, type VitalsProps } from "@/ui/components/vitals"
import { WaveAnnouncement } from "@/ui/components/wave-announcement"
import { WaveStatus } from "@/ui/components/wave-status"
import { WeaponPanel } from "@/ui/components/weapon-panel"

const STATION_NAMES = { supply: "le ravitaillement", workbench: "l’établi", armory: "l’armurerie", beacon: "la balise d’appel" }

const CROSSHAIR_COLORS = { white: "#eaffff", green: "#5dff6a", yellow: "#ffe14d", cyan: "#4de8ff", red: "#ff5a4d" }

export interface HudProps {
  snapshot: Readonly<HudSnapshot>
  /** Name on the player card. */
  playerName?: string
  /** The portrait of the player in the look they wear, as their browser drew it. */
  portrait?: string
  /** Where the player stands, as the server says it; absent when not signed in. */
  standing?: VitalsProps["standing"]
  /** The boost running, `null` without one; the clock it is read on, and what to do once it is over. */
  boost?: BoostBadgeProps["boost"] | null
  boostClock?: BoostBadgeProps["now"]
  boostEnd?: BoostBadgeProps["onEnd"]
  settings?: Readonly<HudSettings>
  /** Name of the key that picks up and opens chests. */
  interactKey?: string
  /** Name of the key that opens the stations. */
  stationKey?: string
  grenadeKey?: string
  medkitKey?: string
  /** Name of the key that opens and closes the whole map. */
  mapKey?: string
  /** Frames per second, shown when given. */
  fps?: number
  onSelectWeapon?: (slotNumber: number) => void
}

/**
 * In-game HUD overlay. Renders a read-only HUD snapshot; it never mutates the
 * snapshot or calls the game. The overlay does not block pointer input.
 *
 * Shape: see `hud-types.ts`.
 */
export const Hud =
  ({ snapshot, playerName = "Soldat", portrait, standing, boost, boostClock, boostEnd, settings = DEFAULT_SETTINGS.hud, interactKey = "F", stationKey = "U", grenadeKey = "A", medkitKey = "X", mapKey = "K", fps, onSelectWeapon }: HudProps) => {
    const { heading, run, vitals, weapons, minimap } = snapshot
    // The local player is named and placed by their profile, as their card is; the game seats the others and names them by it.
    const listed: ListedPlayer[] = (snapshot.players ?? []).map((player, index) => ({
      seat: player.seat,
      name: index === 0 ? playerName : (player.name ?? `Joueur ${player.seat + 1}`),
      level: index === 0 ? standing?.level : undefined,
      kills: index === 0 ? run?.ownKills : undefined,
      health: player.health,
      state: player.state,
    }))

    return (
      <div
        className="hud"
        style={
          {
            "--hud-scale": settings.scale / 100,
            "--crosshair-color": settings.crosshair === "none" ? undefined : CROSSHAIR_COLORS[settings.crosshair],
          } as CSSProperties
        }
      >
        {snapshot.scope && <img className="hud__scope" src={`/assets/ui/scope-${snapshot.scope}.png`} alt="" />}
        <DamageOverlay hurt={snapshot.hurt ?? 0} health={vitals.health} />
        {fps !== undefined && <p className="hud__fps">{Math.round(fps)} IPS</p>}
        <div className="hud__map">{settings.minimap && <Minimap heading={heading} {...minimap} zone={snapshot.zone} mapKey={mapKey} />}</div>
        {run && <WaveStatus {...run} />}
        {settings.compass && <CompassBar heading={heading} />}
        {snapshot.boss && <BossBar {...snapshot.boss} />}
        {snapshot.playersShown && snapshot.players && <PlayersList players={listed} wave={run?.wave ?? 0} waveCount={run?.waveCount ?? 0} />}
        {snapshot.announcement && <WaveAnnouncement key={snapshot.announcement.wave} {...snapshot.announcement} />}
        {snapshot.station ? (
          <InteractPrompt keyName={stationKey} label={snapshot.station.kind === "beacon" ? "activer" : "ouvrir"} detail={STATION_NAMES[snapshot.station.kind]} />
        ) : snapshot.pickup ? (
          <InteractPrompt keyName={interactKey} label={snapshot.swaps ? "échanger" : "ramasser"} detail={snapshot.pickup} />
        ) : (
          snapshot.chestInReach && <InteractPrompt keyName={interactKey} label="ouvrir" detail="le coffre" />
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
        {boost && <BoostBadge boost={boost} now={boostClock} onEnd={boostEnd} />}
        <Vitals
          name={playerName}
          portrait={portrait}
          standing={standing}
          health={vitals.health}
          guard={vitals.guard}
          stamina={vitals.stamina}
          credits={snapshot.credits}
          winds={run ? snapshot.life?.winds : undefined}
        />
        {run && snapshot.life && !snapshot.life.offer && <LifeStatus {...snapshot.life} />}
        <WeaponPanel {...weapons} onSelect={onSelectWeapon} />
        {snapshot.supplies && <SupplyCounts {...snapshot.supplies} grenadeKey={grenadeKey} medkitKey={medkitKey} />}
        {settings.crosshair !== "none" && !snapshot.scope && <Crosshair />}
        {snapshot.wholeMap && <FullMap map={snapshot.wholeMap} closeKey={mapKey} />}
      </div>
    )
  }
