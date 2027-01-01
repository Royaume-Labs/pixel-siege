import type { Difficulty } from "@/types/releases"
import { UnlockCondition } from "@/components/game/unlock-condition"
import { Kicker } from "@/components/ui/kicker"
import { cn } from "@/lib/cn"

export interface DifficultyTileProps {
  difficulty: Difficulty
  selected: boolean
  level: number
  onSelect: () => void
  className?: string
}

const TONES = { easy: "success", normal: "info", hard: "siege", nightmare: "danger" } as const

/** A difficulty as a tile to pick: its name in the display type, what it changes, its lock while the level is under. */
export const DifficultyTile = ({ difficulty, selected, level, onSelect, className }: DifficultyTileProps) => {
  const locked = level < difficulty.level
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      disabled={locked}
      onClick={onSelect}
      className={cn(
        "px-block flex flex-col gap-12 p-20 text-left px-focus transition-colors [--px-border:2px] [--px-fill:var(--color-bg-raised)] [--px-line:var(--color-line)] px-stair hover:[--px-fill:var(--color-bg-hover)]",
        selected &&
          "[--px-fill:var(--color-bg-overlay)] [--px-line:var(--color-siege)] hover:[--px-fill:var(--color-bg-overlay)] hover:[--px-line:var(--color-siege)]",
        locked && "cursor-not-allowed opacity-70 hover:[--px-fill:var(--color-bg-raised)] hover:[--px-line:var(--color-line)]",
        className,
      )}
      style={{ "--tone": `var(--color-${TONES[difficulty.id]})` } as React.CSSProperties}
    >
      <span className="flex items-center justify-between gap-8">
        <Kicker tone={TONES[difficulty.id]} className="text-(--tone)">
          {difficulty.id === "nightmare" ? "Sans pitié" : difficulty.id === "hard" ? "Résistance" : difficulty.id === "normal" ? "Équilibre" : "Reconnaissance"}
        </Kicker>
        <span className="font-mono text-xs text-text-faint tabular-nums">Score ×{difficulty.scoreMul}</span>
      </span>
      <span
        className={cn(
          "flex h-72 items-end bg-dither px-12 pb-8 font-display text-4xl leading-none tracking-[var(--track-tight)] uppercase",
          selected ? "text-(--tone)" : "text-text",
        )}
        style={{ backgroundColor: locked ? "var(--color-bg)" : `color-mix(in srgb, var(--tone) 12%, var(--color-bg))` }}
      >
        {difficulty.label}
      </span>
      <span className="text-sm text-text-dim">{difficulty.brief}</span>
      {locked ? <UnlockCondition level={difficulty.level} current={level} /> : null}
    </button>
  )
}
