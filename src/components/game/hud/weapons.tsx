import type { HudWeapons } from "@/types/hud"
import { formatNumber } from "@/lib/format"
import { Kbd } from "@/components/ui/kbd"
import { WeaponIcon } from "@/components/game/weapon-icon"
import { HudFrame } from "@/components/game/hud/frame"
import { cn } from "@/lib/cn"

export interface HudWeaponPanelProps {
  weapons: HudWeapons
  className?: string
}

/** The rounds of a weapon: the magazine then the reserve; a blade says it is one. */
const Rounds = ({ magazine, reserve }: { magazine?: number; reserve?: number }) =>
  magazine === undefined ? (
    <span className="font-display text-lg leading-none tracking-[var(--track)] text-text-dim uppercase">Mêlée</span>
  ) : (
    <span className={cn("flex items-baseline gap-4 tabular-nums", magazine <= 10 ? "text-danger" : "text-text")}>
      <span className="font-display text-3xl leading-none tracking-[var(--track-tight)]">{formatNumber(magazine)}</span>
      <span className="font-mono text-sm text-text-faint">/ {reserve === undefined ? "—" : formatNumber(reserve)}</span>
    </span>
  )

/** The weapons carried, bottom right: the one in hand on a line (its key, its picture, its name, its skin, its rounds), the other under it; the key of each slot beside it. */
export const HudWeaponPanel = ({ weapons, className }: HudWeaponPanelProps) => (
  <div className={cn("flex flex-col items-end gap-6", className)}>
    {weapons.items.map((weapon, slot) => {
      const active = slot === weapons.activeSlot
      if (!weapon) {
        return (
          <HudFrame key={slot} className="flex h-32 w-[calc(300*var(--ui-unit))] items-center gap-8 px-10 py-6 opacity-60">
            <Kbd>{slot + 1}</Kbd>
            <span className="font-mono text-xs text-text-faint">Vide</span>
          </HudFrame>
        )
      }
      return (
        <HudFrame
          key={slot}
          className={cn("flex w-[calc(300*var(--ui-unit))] items-center gap-8 px-10 py-8", active ? "[--px-line:var(--color-siege)]" : "opacity-80")}
        >
          <Kbd>{slot + 1}</Kbd>
          <WeaponIcon model={weapon.model} className={cn("shrink-0", active ? "h-24" : "h-16 opacity-70")} />
          <span className="flex min-w-0 flex-1 flex-col gap-2">
            <span
              className={cn(
                "truncate leading-none tracking-[var(--track-tight)] uppercase",
                active ? "font-display text-md text-text" : "text-xs text-text-dim",
              )}
            >
              {weapon.name}
            </span>
            {active ? <span className="truncate text-2xs text-text-faint">{weapon.skin}</span> : null}
          </span>
          {active ? <Rounds magazine={weapon.magazine} reserve={weapon.reserve} /> : null}
        </HudFrame>
      )
    })}
  </div>
)
