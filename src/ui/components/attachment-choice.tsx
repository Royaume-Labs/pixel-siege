/*
 * A line of a list of the casier: a picture or an empty frame, a name, and
 * what is said of it, mounted or shut. The lists of the attachments and of
 * the mounts are made of it.
 */
import type { ReactNode } from "react"

export interface AttachmentChoiceProps {
  /** The picture of the thing, `null` for an empty frame. */
  picture?: string | null
  name: ReactNode
  /** What is said of it under its name: mounted, or what opens it. */
  children?: ReactNode
  /** Mounted, the chosen one of the list. */
  pressed?: boolean
  /** Shut until a level or a purchase. */
  locked?: boolean
  /** What is said in the small figures of the game, or in the type of the body: the name of a thing worn. */
  said?: "figures" | "body"
  onClick: () => void
  onPointerEnter?: () => void
  onPointerLeave?: () => void
  onFocus?: () => void
  onBlur?: () => void
}

/** The frame a picture, or an empty place, takes on the left of a line. */
const FRAME = "row-span-2 h-[calc(44*var(--ui-unit))] w-[calc(56*var(--ui-unit))]"
/** The small icons a line holds: a tick, a padlock, a price. */
const ICONS =
  "[&_.ui-check]:h-3 [&_.ui-check]:w-3 [&_.ui-check]:fill-none [&_.ui-check]:stroke-current [&_.ui-check]:[stroke-width:2.4] " +
  "[&_.wardrobe__lock]:h-3 [&_.wardrobe__lock]:w-3 [&_.wardrobe__lock]:fill-current [&_.roy-icon]:h-3 [&_.roy-icon]:w-3 " +
  "[&_.wardrobe__price]:gap-1.5 [&_.wardrobe__price]:text-inherit [&_.wardrobe__price]:font-inherit [&_.wardrobe__price]:tracking-inherit"
/** What is said of a line in the small figures of the game: a level, a price, « Monté ». */
const FIGURES = `inline-flex flex-nowrap items-center gap-1 font-mono text-[calc(12*var(--ui-unit))] tracking-[var(--track-wide)] uppercase whitespace-nowrap text-text-dim group-aria-pressed:text-accent ${ICONS} empty:hidden`
/** What is said of a line in the type of the body: the name of what a mount wears. */
const BODY = `inline-flex items-center font-body text-[calc(14*var(--ui-unit))] font-semibold tracking-[var(--track)] whitespace-nowrap text-text ${ICONS} empty:hidden`

export const AttachmentChoice =
  ({ picture, name, children, pressed = false, locked = false, said = "figures", onClick, onPointerEnter, onPointerLeave, onFocus, onBlur }: AttachmentChoiceProps) => (
    <button
      type="button"
      className={
        "attachment-choice group grid grid-cols-[calc(56*var(--ui-unit))_minmax(0,1fr)] items-center gap-x-2 gap-y-2 border border-l-3 border-line border-l-line-strong " +
        "cursor-pointer bg-linear-to-b from-bg-overlay to-bg-raised pt-6 pr-10 pb-7 pl-6 text-left text-text " +
        "transition-[border-color,background] duration-[var(--duration)] hover:border-accent focus-visible:border-accent focus-visible:outline-none " +
        "aria-pressed:border-accent aria-pressed:from-accent-soft data-locked:text-text-dim data-locked:[&>img]:[filter:grayscale(0.8)_brightness(0.7)]"
      }
      aria-pressed={pressed}
      data-locked={locked ? "true" : undefined}
      onClick={onClick}
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
      onFocus={onFocus}
      onBlur={onBlur}
    >
      {picture ? (
        <img src={picture} alt="" className={`${FRAME} object-contain [image-rendering:pixelated]`} />
      ) : (
        <span className={`attachment-choice__blank ${FRAME} border border-dashed border-line-strong`} />
      )}
      <span className="attachment-choice__name truncate text-[calc(16*var(--ui-unit))] leading-[1.15] font-bold tracking-[var(--track)] uppercase">{name}</span>
      <span className={`attachment-choice__state ${said === "figures" ? FIGURES : BODY}`}>{children}</span>
    </button>
  )
