import { Slider as BaseSlider } from "@base-ui/react/slider"
import { useId, type ReactNode } from "react"
import { cn } from "@/lib/cn"

export interface SliderProps {
  value: number
  onChange: (value: number) => void
  min: number
  max: number
  step?: number
  disabled?: boolean
  label?: ReactNode
  /** The id of what names the gauge elsewhere on its line; its own name is then left out. */
  labelledBy?: string
  hint?: ReactNode
  format?: (value: number) => ReactNode
  className?: string
}

const TRACK = "px-block px-notch relative h-12 flex-1 [--px-fill:var(--color-bg)] [--px-line:var(--color-steel)] [--px-border:1px]"
const THUMB =
  "px-block px-notch px-focus absolute top-1/2 left-0 z-10 size-24 -translate-x-1/2 -translate-y-1/2 [--px-fill:var(--color-steel-bright)] [--px-line:var(--color-text)] transition-[scale] data-dragging:scale-110 data-disabled:opacity-50"

/** A gauge the player sets: a track, a square thumb, the figure beside in monospace. */
export const Slider = ({ value, onChange, min, max, step = 1, disabled, label, labelledBy, hint, format, className }: SliderProps) => {
  const id = useId()
  const named = labelledBy ?? id
  return (
    <div className={cn("flex flex-col gap-8", className)}>
      <div className={cn("flex items-baseline gap-12", label && !labelledBy ? "justify-between" : "justify-end")}>
        {label && !labelledBy ? (
          <span id={id} className="text-md font-semibold text-text">
            {label}
          </span>
        ) : null}
        <span className="font-mono text-base text-roy tabular-nums">{format ? format(value) : value}</span>
      </div>
      <BaseSlider.Root
        value={value}
        onValueChange={(next) => onChange(Number(next))}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        aria-labelledby={label || labelledBy ? named : undefined}
      >
        <BaseSlider.Control className="flex items-center">
          <BaseSlider.Track className={TRACK}>
            <BaseSlider.Indicator className="absolute inset-y-2 left-2 bg-roy" />
            <BaseSlider.Thumb className={THUMB} />
          </BaseSlider.Track>
        </BaseSlider.Control>
      </BaseSlider.Root>
      {hint ? <span className="text-xs text-text-faint">{hint}</span> : null}
    </div>
  )
}
