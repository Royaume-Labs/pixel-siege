import { Switch as BaseSwitch } from "@base-ui/react/switch"
import type { ReactNode } from "react"
import { cn } from "@/lib/cn"

export interface SwitchProps {
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  disabled?: boolean
  label?: ReactNode
  /** The id of what names the switch elsewhere on its line, for a switch set in a row that says its name. */
  labelledBy?: string
  className?: string
}

/** An on-off cut as a block: the thumb is a square that slides by whole pixels. */
export const Switch = ({ checked, onCheckedChange, disabled, label, labelledBy, className }: SwitchProps) => {
  const control = (
    <BaseSwitch.Root
      checked={checked}
      onCheckedChange={onCheckedChange}
      disabled={disabled}
      aria-label={label || labelledBy ? undefined : "Activer"}
      aria-labelledby={labelledBy}
      className="group/switch"
    >
      <BaseSwitch.Thumb
        className={cn(
          "px-block flex h-24 w-44 items-center p-3 [--px-fill:var(--color-bg)] [--px-line:var(--color-steel)] px-notch",
          "transition-colors duration-[var(--duration-fast)] data-checked:[--px-fill:var(--color-siege)] data-checked:[--px-line:var(--color-siege-bright)]",
          "data-disabled:opacity-50",
          className,
        )}
      >
        <span className="relative z-10 size-16 bg-steel transition-[translate,background-color] duration-[var(--duration-fast)] ease-out group-data-checked/switch:translate-x-20 group-data-checked/switch:bg-steel-bright" />
      </BaseSwitch.Thumb>
    </BaseSwitch.Root>
  )
  if (!label) return control
  return (
    <label className="flex cursor-pointer items-center gap-12">
      {control}
      <span className="text-md text-text">{label}</span>
    </label>
  )
}
