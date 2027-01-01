import { CURRENT_VERSION, RELEASES } from "@/data/releases"
import { Kicker } from "@/components/ui/kicker"
import { Tooltip } from "@/components/ui/tooltip"
import { cn } from "@/lib/cn"

export interface ReleaseChipProps {
  unread: boolean
  onRead: () => void
  className?: string
}

/** What the home says of a release not read yet: a chip on the stage, its first line on hover. */
export const ReleaseChip = ({ unread, onRead, className }: ReleaseChipProps) => {
  if (!unread) return null
  const release = RELEASES.find((item) => item.version === CURRENT_VERSION)
  const highlight = release?.sections.find((section) => section.kind === "highlights")?.bullets[0]
  return (
    <Tooltip content={highlight ?? ""} side="left">
      <button
        type="button"
        onClick={onRead}
        className={cn(
          "px-block flex h-32 items-center gap-10 px-12 px-focus px-pressable [--px-fill:var(--color-siege-soft)] [--px-line:var(--color-siege)] px-notch hover:[--px-line:var(--color-siege-bright)]",
          className,
        )}
      >
        <Kicker tone="siege" mark={false}>
          Mise à jour · v{CURRENT_VERSION}
        </Kicker>
        <span className="font-display text-sm leading-none tracking-[var(--track)] text-text uppercase">Lire</span>
      </button>
    </Tooltip>
  )
}
