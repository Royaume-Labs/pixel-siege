import { useId, type InputHTMLAttributes, ReactNode } from "react"
import { PixelIcon, type IconName } from "@/components/icons/pixel-icon"
import { cn } from "@/lib/cn"

export type TextFieldLook = "field" | "quiet"

export interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "id"> {
  id?: string
  label?: ReactNode
  hint?: ReactNode
  error?: ReactNode
  icon?: IconName
  /** `field`: the steel frame of a form. `quiet`: the frame of the lists it sits among, for a search inside a panel. */
  look?: TextFieldLook
  /** Empties the field from its end; shown while there is something to empty. */
  onClear?: () => void
  className?: string
}

const FRAME =
  "px-block px-notch flex h-44 w-full items-center gap-10 px-14 transition-colors [--px-fill:var(--color-bg)] focus-within:[--px-line:var(--color-siege)] data-invalid:[--px-line:var(--color-danger)]"

const LOOKS: Record<TextFieldLook, string> = {
  field: "[--px-line:var(--color-steel)] hover:[--px-line:var(--color-steel-bright)]",
  quiet: "[--px-line:var(--color-line)] hover:[--px-line:var(--color-steel)]",
}

/** A field to write in: a notched block, its text in monospace, what is wrong said under it, what clears it at its end. */
export const TextField = ({ label, hint, error, icon, look = "field", onClear, className, ...rest }: TextFieldProps) => {
  const auto = useId()
  const field = (
    <span data-invalid={error ? "" : undefined} className={cn(FRAME, LOOKS[look], className)}>
      {icon ? <PixelIcon name={icon} className="text-text-faint" /> : null}
      <input
        {...rest}
        id={rest.id ?? auto}
        className="h-full min-w-0 flex-1 appearance-none bg-transparent font-mono text-base text-text outline-none placeholder:text-text-faint [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden"
      />
      {onClear && rest.value ? (
        <button type="button" aria-label="Effacer" onClick={onClear} className="text-text-faint transition-colors hover:text-text">
          <PixelIcon name="close" />
        </button>
      ) : null}
    </span>
  )
  if (!label) return field
  return (
    <div className="flex flex-col gap-8">
      <label htmlFor={rest.id ?? auto} className="text-md font-semibold text-text">
        {label}
      </label>
      {field}
      {error ? (
        <span role="alert" className="text-xs text-danger">
          {error}
        </span>
      ) : hint ? (
        <span className="text-xs text-text-faint">{hint}</span>
      ) : null}
    </div>
  )
}
