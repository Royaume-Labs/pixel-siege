import { useState } from "react"
import type { AttachmentLoadout } from "@/types/loadout"
import type { Arm } from "@/types/shop"
import { BASE_STATS } from "@/data/shop/weapon/stats"
import { attachmentOf, mountsOf } from "@/data/shop/loadout"
import { MOUNT_LABELS } from "@/data/shop/attachments"
import { PixelIcon } from "@/components/icons/pixel-icon"
import { EmptyState } from "@/components/ui/empty-state"
import { AttachmentOption } from "@/features/loadout/attachment/option"
import { cn } from "@/lib/cn"

export interface AttachmentPanelProps {
  arm: Arm
  mounted: AttachmentLoadout
  className?: string
}

/** The mounts of the weapon one under the other, what each holds; the one opened shows what the weapon can take there, an attachment a block. */
export const AttachmentPanel = ({ arm, mounted, className }: AttachmentPanelProps) => {
  const mounts = mountsOf(arm.model)
  const [open, setOpen] = useState<keyof typeof MOUNT_LABELS | null>(mounts[0]?.mount ?? null)
  const base = BASE_STATS[arm.id] ?? {}

  if (!mounts.length) {
    return (
      <EmptyState
        icon="rifle"
        title="Aucun accessoire"
        description="Cette arme ne reçoit aucun accessoire : son apparence seule se règle."
        className="m-auto"
      />
    )
  }
  return (
    <ul className={cn("scroll-quiet flex min-h-0 flex-col gap-6 overflow-y-auto p-12", className)}>
      {mounts.map(({ mount, options }) => {
        const current = attachmentOf(mounted[mount])
        const expanded = open === mount
        return (
          <li key={mount} className="px-block flex flex-col [--px-fill:var(--color-bg)] [--px-line:var(--color-line)] px-notch">
            <button
              type="button"
              aria-expanded={expanded}
              onClick={() => setOpen(expanded ? null : mount)}
              className="flex w-full cursor-pointer items-center gap-10 px-14 py-10 text-left"
            >
              <span className="flex min-w-0 flex-1 flex-col gap-2">
                <span className="font-pixel text-2xs leading-none tracking-[var(--track)] text-text-faint uppercase">{MOUNT_LABELS[mount]}</span>
                <span className={cn("truncate text-md leading-tight", current ? "text-text" : "text-text-dim")}>{current?.name ?? "Aucun"}</span>
              </span>
              <PixelIcon name={expanded ? "chevron-up" : "chevron-down"} className="shrink-0 text-text-dim" />
            </button>
            {expanded ? (
              <ul className="flex flex-col gap-6 px-14 pb-14">
                {options.map((attachment) => (
                  <AttachmentOption key={attachment.id} arm={arm} attachment={attachment} base={base} mounted={mounted[mount] === attachment.id} />
                ))}
              </ul>
            ) : null}
          </li>
        )
      })}
    </ul>
  )
}
