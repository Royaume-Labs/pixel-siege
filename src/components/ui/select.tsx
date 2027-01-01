import { Select as BaseSelect } from "@base-ui/react/select"
import type { ReactNode } from "react"
import { PixelIcon } from "@/components/icons/pixel-icon"
import { cn } from "@/lib/cn"

export interface SelectOption {
  value: string
  label: ReactNode
  disabled?: boolean
}

export interface SelectProps {
  value: string
  onChange: (value: string) => void
  options: readonly SelectOption[]
  label?: ReactNode
  /** The id of what names the choice elsewhere on its line, for a choice set in a row that says its name. */
  labelledBy?: string
  placeholder?: ReactNode
  disabled?: boolean
  className?: string
}

const FIELD =
  "px-block px-notch flex h-44 w-full items-center gap-10 px-14 [--px-fill:var(--color-bg)] [--px-line:var(--color-steel)] transition-colors data-popup-open:[--px-line:var(--color-siege)] hover:[--px-line:var(--color-steel-bright)] data-popup-open:hover:[--px-line:var(--color-siege)] data-disabled:opacity-50"
const ITEM =
  "group/item flex h-36 cursor-default items-center gap-10 px-14 text-md text-text-dim outline-none data-highlighted:bg-bg-hover data-highlighted:text-text data-selected:text-text data-disabled:text-text-faint"

/** A choice among a few, in a list that drops under the field. */
export const Select = ({ value, onChange, options, label, labelledBy, placeholder = "Choisir", disabled, className }: SelectProps) => {
  const field = (
    <BaseSelect.Root value={value} onValueChange={(next) => onChange(String(next ?? ""))} items={options} disabled={disabled}>
      <BaseSelect.Trigger className={FIELD} aria-label={labelledBy || typeof label !== "string" ? undefined : label} aria-labelledby={labelledBy}>
        <BaseSelect.Value placeholder={placeholder} className="flex-1 truncate text-left text-md text-text data-placeholder:text-text-faint" />
        <BaseSelect.Icon className="text-text-dim">
          <PixelIcon name="chevron-down" />
        </BaseSelect.Icon>
      </BaseSelect.Trigger>
      <BaseSelect.Portal>
        <BaseSelect.Positioner sideOffset={6} className="z-[var(--z-dialog)] outline-none">
          <BaseSelect.Popup
            className={cn(
              "px-block max-h-360 w-(--anchor-width) min-w-(--anchor-width) overflow-y-auto p-8 px-texture-dither [--px-fill:var(--color-plate-strong)] [--px-line:var(--color-steel)] [--px-shadow:var(--px-lift)] px-notch",
              "transition-[opacity,translate] duration-[var(--duration-fast)] data-ending-style:opacity-0 data-starting-style:translate-y-[-6px] data-starting-style:opacity-0",
              className,
            )}
          >
            {options.map((option) => (
              <BaseSelect.Item key={option.value} value={option.value} disabled={option.disabled} className={ITEM}>
                <span aria-hidden className="h-full w-[3px] scale-y-0 bg-siege transition-transform group-data-highlighted/item:scale-y-100" />
                <BaseSelect.ItemText className="flex-1 truncate">{option.label}</BaseSelect.ItemText>
                <BaseSelect.ItemIndicator className="text-siege">
                  <PixelIcon name="check" />
                </BaseSelect.ItemIndicator>
              </BaseSelect.Item>
            ))}
          </BaseSelect.Popup>
        </BaseSelect.Positioner>
      </BaseSelect.Portal>
    </BaseSelect.Root>
  )
  if (!label) return field
  return (
    <label className="flex flex-col gap-8">
      <span className="text-md font-semibold text-text">{label}</span>
      {field}
    </label>
  )
}
