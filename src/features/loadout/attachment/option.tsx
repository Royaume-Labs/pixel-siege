import { useState } from "react"
import type { Attachment, TuneStat } from "@/types/loadout"
import type { Arm } from "@/types/shop"
import { attachmentPicture, fireLines, unlockLabel } from "@/data/shop/loadout"
import { statLabel } from "@/data/shop/weapon/stats"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { RoyIcon } from "@/components/game/roy-icon"
import { StatBar } from "@/components/game/stat/bar"
import { useToast } from "@/components/ui/toast-provider"
import { short } from "@/engine/server/balance"
import { usePlayer } from "@/app/providers/player-provider"
import { cn } from "@/lib/cn"

export interface AttachmentOptionProps {
  arm: Arm
  attachment: Attachment
  /** What the weapon is before anything is mounted on it, for the bars to start from. */
  base: Readonly<Partial<Record<TuneStat, number>>>
  mounted: boolean
}

/** An attachment made for the weapon: its picture, what it is, what it changes on the weapon bar by bar, and the way to mount it. What it costs is asked before it is taken. */
export const AttachmentOption = ({ arm, attachment, base, mounted }: AttachmentOptionProps) => {
  const player = usePlayer()
  const { toast } = useToast()
  const [asking, setAsking] = useState(false)
  const { profile, owned } = player
  const reached = "level" in attachment.unlock ? profile.standing.level >= attachment.unlock.level : owned.attachments.includes(attachment.id)
  const price = "price" in attachment.unlock ? attachment.unlock.price : null
  const toBuy = !reached && price !== null
  const affordable = toBuy && !short(profile.roy, price ?? 0)
  const effects = Object.entries(attachment.effects) as [TuneStat, number][]

  // Mounting and taking off show on the weapon itself: nothing more is said of it.
  const mount = () => void player.mountAttachment(arm.id, attachment.mount, mounted ? null : attachment.id)
  const buy = () => {
    setAsking(false)
    // The server sells it: said when it was paid, and why not by the provider.
    void player.buyAttachment(attachment.id).then((paid) => {
      if (paid) toast({ kicker: "Casier", title: "Accessoire acheté", detail: `${attachment.name}, pour toute arme qui le reçoit`, tone: "roy", icon: "patch" })
    })
  }

  return (
    <li
      className={cn(
        "px-block flex flex-col gap-10 p-12 [--px-fill:var(--color-bg-raised)] [--px-line:var(--color-line)] px-notch",
        mounted && "[--px-line:var(--color-siege)]",
      )}
    >
      <div className="flex items-start gap-12">
        <span className="px-block flex size-64 shrink-0 items-center justify-center bg-bg [--px-line:var(--color-line)] px-notch">
          <img src={attachmentPicture(arm.model, attachment.id)} alt="" draggable={false} className="image-rendering-pixelated size-full object-contain p-4" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <span className="text-md leading-tight font-semibold text-text">{attachment.name}</span>
          <span className="text-xs leading-relaxed text-text-faint">{attachment.line}</span>
          {attachment.fire ? (
            <ul className="flex flex-col gap-2">
              {fireLines(attachment.fire).map((line) => (
                <li key={line} className="text-xs text-roy">
                  {line}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>
      {effects.length ? (
        <ul className="flex flex-col gap-4">
          {effects.map(([stat, level]) => (
            <li key={stat}>
              <StatBar label={statLabel(stat)} level={base[stat] ?? 0} delta={level} />
            </li>
          ))}
        </ul>
      ) : null}
      <div className="flex items-center justify-between gap-8">
        {mounted ? (
          <Badge tone="siege">Monté</Badge>
        ) : reached ? null : (
          <Badge tone={affordable ? "roy" : "steel"} icon={toBuy ? undefined : "lock"}>
            {unlockLabel(attachment)}
          </Badge>
        )}
        {mounted ? (
          <Button size="sm" variant="secondary" onClick={mount}>
            Retirer
          </Button>
        ) : reached ? (
          <Button size="sm" variant="primary" onClick={mount}>
            Monter
          </Button>
        ) : toBuy ? (
          <Button size="sm" variant="secondary" disabled={!affordable} onClick={() => setAsking(true)}>
            {affordable ? (
              <span className="inline-flex items-center gap-6">
                <RoyIcon className="size-[calc(16*var(--ui-unit))]" />
                {price}
              </span>
            ) : (
              "Pas assez de ROY"
            )}
          </Button>
        ) : null}
      </div>
      <ConfirmDialog
        open={asking}
        title="Acheter cet accessoire ?"
        message={`${attachment.name} · ${price} ROY, payés une fois pour toutes les armes qui le reçoivent.`}
        confirmLabel="Acheter"
        onConfirm={buy}
        onClose={() => setAsking(false)}
      />
    </li>
  )
}
