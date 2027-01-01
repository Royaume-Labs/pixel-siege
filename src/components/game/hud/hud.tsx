import { useRef, type PointerEvent, type ReactNode } from "react"
import type { HudLayout, HudPlaced, HudPlayerCard, HudSnapshot, HudZone } from "@/types/hud"
import { HUD_ZONE_LABELS } from "@/data/hud"
import { hudFit } from "@/lib/hud-placement"
import { HudAnnouncementBanner } from "@/components/game/hud/announcement"
import { HudBossBar } from "@/components/game/hud/boss"
import { HudBoost } from "@/components/game/hud/boost"
import { HudCompass } from "@/components/game/hud/compass"
import { HudCrosshair } from "@/components/game/hud/crosshair"
import { HudFrame } from "@/components/game/hud/frame"
import { HudInteractPrompt } from "@/components/game/hud/interact"
import { HudLife } from "@/components/game/hud/life"
import { HudMinimap } from "@/components/game/hud/minimap"
import { HudPlayers } from "@/components/game/hud/players"
import { HudSupplies } from "@/components/game/hud/supplies"
import { HudVitals } from "@/components/game/hud/vitals"
import { HudWave } from "@/components/game/hud/wave"
import { HudWeaponPanel } from "@/components/game/hud/weapons"
import { cn } from "@/lib/cn"

export interface HudProps {
  snapshot: HudSnapshot
  card: HudPlayerCard
  /** The colour of the crosshair, as the settings of the player say it. */
  crosshairColour: string
  /** What the disposition of the player hides. */
  hidden?: readonly HudZone[]
  /** Where the player left the zones; a zone left out stands where the interface places it. */
  layout?: HudLayout
  /** Every plate off: the setting of the HUD, whatever the player chose for one zone. */
  bare?: boolean
  /** The zones take the pointer to be moved: the mock of the HUD, never the game. */
  edit?: boolean
  /** The zone under the hand, for the tools of the mock. */
  selected?: HudZone | null
  onSelect?: (zone: HudZone) => void
  onPlace?: (zone: HudZone, placed: HudPlaced) => void
  /** Names each zone, for whoever builds the interface; never in the game. */
  labels?: boolean
  className?: string
}

/** Where each zone stands before the player touches it: stuck to the edge it belongs to, on any screen. */
const AT: Readonly<Record<HudZone, string>> = {
  minimap: "top-24 left-24",
  wave: "top-24 left-24",
  compass: "top-16 left-1/2 -translate-x-1/2",
  boss: "top-[calc(64*var(--ui-unit))] left-1/2 -translate-x-1/2",
  boost: "top-[calc(56*var(--ui-unit))] right-24",
  fps: "top-24 right-24",
  players: "top-[calc(236*var(--ui-unit))] left-24",
  vitals: "bottom-24 left-24",
  supplies: "bottom-[calc(172*var(--ui-unit))] right-24",
  weapons: "bottom-24 right-24",
  zone: "bottom-[calc(142*var(--ui-unit))] left-24",
}

/** Where the zones of the left edge stand while the mini-carte shows above them. */
const UNDER_MAP: Readonly<Partial<Record<HudZone, string>>> = {
  wave: "top-[calc(156*var(--ui-unit))] left-24",
  players: "top-[calc(328*var(--ui-unit))] left-24",
}

const atOf = (zone: HudZone, map: boolean) => (map ? (UNDER_MAP[zone] ?? AT[zone]!) : AT[zone]!)

/** What takes the plate off every block under it. */
const BARE = "[--color-plate:transparent] [--color-line-strong:transparent]"
/** The blocks stuck to the bottom edge, whose name reads better under them than over them. */
const BELOW: readonly HudZone[] = ["vitals", "weapons", "supplies"]
const EDGED = "pointer-events-auto cursor-grab outline-2 outline-dashed outline-offset-4"

interface ZoneProps {
  zone: HudZone
  placed?: HudPlaced
  /** Where the zone stands before the player touches it. */
  at: string
  /** Every plate off, whatever the player chose for one zone. */
  bare: boolean
  hidden: boolean
  edit: boolean
  selected: boolean
  labels: boolean
  onSelect?: (zone: HudZone) => void
  onPlace?: (zone: HudZone, placed: HudPlaced) => void
  children: ReactNode
}

interface Drag {
  x: number
  y: number
  /** Where the zone stood when taken, as drawn, and the scene it stands in: its share is reckoned from them. */
  offset: { x: number; y: number }
  size: { x: number; y: number }
  stage: { x: number; y: number }
  start: HudPlaced
}

/** A block of the HUD where the player stands it: at its edge until touched, then where they left it, the size they gave it. */
const Zone = ({ zone, placed, at, bare, hidden, edit, selected, labels, onSelect, onPlace, children }: ZoneProps) => {
  const drag = useRef<Drag | null>(null)
  if (hidden || placed?.hidden) return null

  const down = (event: PointerEvent<HTMLDivElement>) => {
    if (!edit) return
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    const stage = event.currentTarget.offsetParent?.getBoundingClientRect()
    const rect = event.currentTarget.getBoundingClientRect()
    const offset = { x: rect.left - (stage?.left ?? 0), y: rect.top - (stage?.top ?? 0) }
    const size = { x: rect.width, y: rect.height }
    const room = { x: stage?.width ?? 1, y: stage?.height ?? 1 }
    const start = placed ?? {
      x: hudFit({ offset: offset.x, size: size.x, stage: room.x }),
      y: hudFit({ offset: offset.y, size: size.y, stage: room.y }),
      scale: 1,
      bare: false,
      hidden: false,
    }
    drag.current = { x: event.clientX, y: event.clientY, offset, size, stage: room, start }
    onSelect?.(zone)
    if (!placed) onPlace?.(zone, start)
  }
  const move = (event: PointerEvent<HTMLDivElement>) => {
    const held = drag.current
    if (!held) return
    onPlace?.(zone, {
      ...held.start,
      x: hudFit({ offset: held.offset.x + event.clientX - held.x, size: held.size.x, stage: held.stage.x }),
      y: hudFit({ offset: held.offset.y + event.clientY - held.y, size: held.size.y, stage: held.stage.y }),
    })
  }
  const up = () => {
    drag.current = null
  }

  const edged = edit ? cn(EDGED, selected ? "outline-siege" : "outline-roy/70") : ""
  const tag =
    labels || edit ? (
      <span
        className={cn(
          "pointer-events-none absolute left-0 flex items-center gap-4 font-mono text-2xs whitespace-nowrap text-roy",
          BELOW.includes(zone) ? "-bottom-20" : "-top-20",
        )}
      >
        <span aria-hidden className="size-6 bg-roy" />
        {HUD_ZONE_LABELS[zone]}
      </span>
    ) : null
  const handlers = { onPointerDown: down, onPointerMove: move, onPointerUp: up }
  if (!placed) {
    return (
      <div className={cn("absolute", at, bare && BARE, edged)} {...handlers}>
        {tag}
        {children}
      </div>
    )
  }
  return (
    <div
      className={cn("absolute origin-top-left", (bare || placed.bare) && BARE, edged)}
      style={{
        left: `${placed.x}%`,
        top: `${placed.y}%`,
        // The zone steps back by the same share of its own drawn size: `100` leaves it against the far edge, on any screen.
        transform: `translate(${-(placed.x * placed.scale)}%, ${-(placed.y * placed.scale)}%) scale(${placed.scale})`,
      }}
      {...handlers}
    >
      {tag}
      {children}
    </div>
  )
}

/** The colour of the crosshair by the choice of the settings. */
export const HUD_CROSSHAIRS: Readonly<Record<string, string>> = {
  white: "#f2e9ea",
  red: "#ff5a4d",
  green: "#6fcf7c",
  cyan: "#4de8ff",
  yellow: "#ffe14d",
  magenta: "#ff4fd2",
}

/**
 * The HUD of a run, over the scene: the wave and the score top left, the compass and the boss top centre, the boost top right,
 * the players left, the crosshair at the centre with what is announced or asked around it, the life and the supplies bottom left,
 * the weapons bottom right. It shows a snapshot and touches nothing; each block stands where the player's disposition puts it.
 */
export const Hud = ({
  snapshot,
  card,
  crosshairColour,
  hidden = [],
  layout,
  bare = false,
  edit = false,
  selected = null,
  onSelect,
  onPlace,
  labels = false,
  className,
}: HudProps) => {
  const { run, boss, announcement, notice, vitals, weapons, players, playersShown, crosshair, interact, boost, supplies, minimap } = snapshot
  // The mini-carte takes the corner: the wave and the players stand under it while it shows.
  const map = Boolean(minimap) && !hidden.includes("minimap")
  const zone = (id: HudZone, children: ReactNode) => (
    <Zone
      key={id}
      zone={id}
      placed={layout?.[id]}
      at={atOf(id, map)}
      bare={bare}
      hidden={hidden.includes(id)}
      edit={edit}
      selected={selected === id}
      labels={labels}
      onSelect={onSelect}
      onPlace={onPlace}
    >
      {children}
    </Zone>
  )
  const low = vitals.health.current > 0 && vitals.health.current <= vitals.health.max * 0.3
  const hurt = snapshot.hurt ?? 0
  return (
    <div className={cn("pointer-events-none absolute inset-0 select-none", className)} aria-label="HUD">
      <span
        key={hurt}
        aria-hidden
        className={cn(
          "absolute inset-0 shadow-[inset_0_0_calc(160*var(--ui-unit))_var(--color-siege)]",
          low ? "opacity-50" : hurt > 0 ? "animate-fade-out" : "opacity-0",
        )}
      />
      {minimap ? zone("minimap", <HudMinimap heading={snapshot.heading} minimap={minimap} />) : null}
      {run ? zone("wave", <HudWave run={run} />) : null}
      {zone("compass", <HudCompass heading={snapshot.heading} />)}
      {boss ? zone("boss", <HudBossBar boss={boss} />) : null}
      {boost ? zone("boost", <HudBoost multiplier={boost.multiplier} seconds={boost.seconds} />) : null}
      {snapshot.fps !== undefined ? zone("fps", <span className="font-mono text-2xs text-text-faint tabular-nums">{Math.round(snapshot.fps)} IPS</span>) : null}
      {playersShown && players?.length ? zone("players", <HudPlayers players={players} localName={card.name} ownKills={run?.ownKills} />) : null}
      <HudCrosshair spread={crosshair.spread} hit={crosshair.hit} colour={crosshairColour} className="absolute top-1/2 left-1/2" />
      {announcement ? <HudAnnouncementBanner announcement={announcement} className="absolute inset-x-0 top-[28%]" /> : null}
      <HudLife reviveIn={snapshot.reviveIn} dead={snapshot.dead} className="absolute inset-x-0 top-[42%]" />
      {notice ? (
        <HudFrame className="absolute top-[calc(50%+40*var(--ui-unit))] left-1/2 -translate-x-1/2 px-12 py-6 text-sm text-text">{notice}</HudFrame>
      ) : null}
      {interact ? <HudInteractPrompt interact={interact} className="absolute bottom-[calc(184*var(--ui-unit))] left-1/2 -translate-x-1/2" /> : null}
      {snapshot.zone
        ? zone("zone", <span className="font-pixel text-2xs tracking-[var(--track-wide)] text-text-faint uppercase">{snapshot.zone} · Zone de combat</span>)
        : null}
      {zone(
        "vitals",
        <HudVitals card={card} health={vitals.health} guard={vitals.guard} stamina={vitals.stamina} winds={snapshot.winds} credits={snapshot.credits} />,
      )}
      {supplies ? zone("supplies", <HudSupplies grenade={supplies.grenade} medkit={supplies.medkit} />) : null}
      {zone("weapons", <HudWeaponPanel weapons={weapons} />)}
    </div>
  )
}
