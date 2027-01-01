import { useMemo } from "react"
import type { AttachmentLoadout } from "@/types/loadout"
import type { Arm, ShotFinish, SkinDefinition } from "@/types/shop"
import { BASE_STATS } from "@/data/shop/weapon/stats"
import { tunesOf } from "@/data/shop/loadout"
import { Kicker } from "@/components/ui/kicker"
import { Panel } from "@/components/ui/panel"
import { StatBlock } from "@/components/game/stat/block"
import { PreviewSlot } from "@/engine/preview-slot"
import type { WeaponSubject } from "@/engine/port"
import type { Hand } from "@/features/loadout/class-list"

export interface WeaponStageProps {
  arm: Arm
  hand: Hand
  skin?: SkinDefinition
  attachments: AttachmentLoadout
  finish?: ShotFinish
}

const HAND_LABEL: Readonly<Record<Hand, string>> = { main: "Arme principale", side: "Arme secondaire" }

/** The weapon of the class on its stage, in its skin and its attachments, and what it is as it fights under it. */
export const WeaponStage = ({ arm, hand, skin, attachments, finish }: WeaponStageProps) => {
  const subject = useMemo<WeaponSubject>(() => ({
    model: arm.model,
    skin: skin ? { id: skin.id, glow: skin.glow, anim: skin.anim } : undefined,
    attachments,
    margin: 0.9,
  }), [arm.model, skin, attachments])
  const base = BASE_STATS[arm.id] ?? {}
  const delta = tunesOf(attachments)

  return (
    <div className="relative flex min-h-0 flex-col gap-16">
      <div className="pointer-events-none absolute inset-x-24 top-8 z-(--z-content) flex flex-col gap-6">
        <span className="flex items-center gap-6 font-pixel text-2xs leading-none tracking-[var(--track-wide)] text-siege-bright uppercase">
          {HAND_LABEL[hand]}
          {skin ? <span className="text-text-dim normal-case">· {skin.name}</span> : null}
          {finish ? <span className="text-roy normal-case">· {finish.name}</span> : null}
        </span>
        <h2 className="font-display text-3xl leading-none tracking-[var(--track-tight)] text-text uppercase [text-shadow:var(--px-lift)]">{arm.name}</h2>
      </div>
      <div className="relative min-h-0 flex-1">
        <span className="absolute inset-0">
          <PreviewSlot
            kind="weapon"
            subject={subject}
            turntable="still"
            lower={0.08}
            label={`${arm.name}, à faire tourner en glissant`}
            fallback={<span className="absolute inset-0 flex items-center justify-center text-text-faint">Aperçu indisponible</span>}
            className="size-full"
          />
        </span>
      </div>
      <Panel variant="sunken" padding="md" className="shrink-0">
        <Kicker tone="steel" className="mb-12">
          Caractéristiques
        </Kicker>
        <StatBlock base={base} delta={delta} />
      </Panel>
    </div>
  )
}
