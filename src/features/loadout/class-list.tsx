import type { Arm } from "@/types/shop"
import { CLASSES, SLOT_LEVELS, type ClassKit } from "@/data/classes"
import { PixelIcon } from "@/components/icons/pixel-icon"
import { Badge } from "@/components/ui/badge"
import { Divider } from "@/components/ui/divider"
import { Kicker } from "@/components/ui/kicker"
import { Panel } from "@/components/ui/panel"
import { WeaponIcon } from "@/components/game/weapon-icon"
import { cn } from "@/lib/cn"

export type Hand = "main" | "side"

export interface ClassListProps {
  /** The level of the player: it says which classes are open. */
  level: number
  kit: ClassKit
  arms: readonly (Arm | undefined)[]
  /** How many attachments stand on each weapon of the class, the main one first. */
  mounted: readonly number[]
  hand: Hand
  onSelect: (slot: number) => void
  onHand: (hand: Hand) => void
  className?: string
}

const CARD =
  "px-block px-notch px-focus flex w-full shrink-0 cursor-pointer items-center gap-12 px-16 py-12 text-left transition-colors [--px-fill:var(--color-bg)] [--px-line:var(--color-line)] hover:[--px-line:var(--color-steel)] aria-current:[--px-fill:var(--color-bg-overlay)] aria-current:[--px-line:var(--color-siege)] disabled:cursor-not-allowed disabled:opacity-60"

const HANDS: readonly Hand[] = ["main", "side"]
const HAND_LABEL: Readonly<Record<Hand, string>> = { main: "Principale", side: "Secondaire" }

/** The classes of the game, those the level opened, and under the one chosen its two weapons. */
export const ClassList = ({ level, kit, arms, mounted, hand, onSelect, onHand, className }: ClassListProps) => (
  <Panel variant="raised" texture="dither" padding="md" className={cn("scroll-quiet flex min-h-0 flex-col gap-12 overflow-y-auto", className)}>
    <Kicker tone="siege">Classes · {CLASSES.filter((entry) => (SLOT_LEVELS[entry.slot - 1] ?? 0) <= level).length} ouvertes</Kicker>
    <ul className="flex flex-col gap-6">
      {CLASSES.map((entry) => {
        const needed = SLOT_LEVELS[entry.slot - 1] ?? 0
        const locked = needed > level
        return (
          <li key={entry.slot}>
            <button
              type="button"
              disabled={locked}
              aria-current={entry.slot === kit.slot ? "true" : undefined}
              onClick={() => onSelect(entry.slot)}
              className={CARD}
            >
              <span className="font-mono text-sm text-text-faint tabular-nums">{entry.slot}</span>
              <span className="flex min-w-0 flex-1 flex-col gap-4">
                <span className="truncate font-display text-lg leading-none tracking-[var(--track-tight)] text-text uppercase">{entry.name}</span>
                <span className="truncate text-xs text-text-dim">
                  {entry.main.name} · {entry.side.name}
                </span>
              </span>
              {locked ? (
                <Badge tone="steel" icon="lock">
                  Niveau {needed}
                </Badge>
              ) : null}
            </button>
          </li>
        )
      })}
    </ul>
    <Divider label="Armes de la classe" className="mr-8 ml-8" />
    <ul className="flex flex-col gap-6">
      {HANDS.map((entry, at) => {
        const arm = arms[at]
        if (!arm) return null
        const count = mounted[at] ?? 0
        return (
          <li key={entry}>
            <button type="button" aria-current={hand === entry ? "true" : undefined} onClick={() => onHand(entry)} className={CARD}>
              <WeaponIcon model={arm.model} className="w-[calc(88*var(--ui-unit))]" />
              <span className="flex min-w-0 flex-1 flex-col gap-4">
                <span className="font-pixel text-2xs leading-none tracking-[var(--track)] text-text-faint uppercase">{HAND_LABEL[entry]}</span>
                <span className="truncate font-display text-lg leading-none tracking-[var(--track-tight)] text-text uppercase">{arm.name}</span>
              </span>
              <span className="flex items-center gap-4 font-mono text-2xs text-text-faint tabular-nums">
                <PixelIcon name="patch" />
                {count}
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  </Panel>
)
