import { useState } from "react"
import { usePlayer } from "@/app/providers/player-provider"
import { CRATES } from "@/data/shop/crates"
import type { CrateDrop, CrateId } from "@/types/shop"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { useToast } from "@/components/ui/toast-provider"
import { Screen } from "@/components/layout/screen"
import { formatNumber } from "@/lib/format"
import { CrateOpening } from "@/features/shop/crate/opening"
import { CrateTile, titled } from "@/features/shop/crate/tile"
import { SectionBar } from "@/features/shop/section-bar"

const LIST = Object.values(CRATES)

/** Caisses: the three crates side by side, each turning above what it gives and what it costs; one opens over everything once paid. */
export const Crates = () => {
  const player = usePlayer()
  const { toast } = useToast()
  const [asking, setAsking] = useState<CrateId | null>(null)
  const [opening, setOpening] = useState<{
    crate: CrateId
    drops: readonly CrateDrop[]
  } | null>(null)

  // The question closes before anything is asked: it is never on screen under the room, nor after it.
  const open = (crate: CrateId) => {
    setAsking(null)
    const drops = player.openCrate(crate)
    if (drops) setOpening({ crate, drops })
    else toast({ kicker: "Boutique", title: "Coffre non ouvert", detail: "Pas assez de ROY.", tone: "danger", icon: "warning" })
  }
  const asked = asking ? CRATES[asking] : null

  return (
    <Screen label="Caisses" padding="none" className="gap-16 px-32 pt-24 pb-16">
      <SectionBar
        title="Caisses"
        subtitle="Un objet sûr, un deuxième et un troisième par chance : des skins, des pièces, des boosts d'XP et des finitions de tir."
      />
      <div className="grid min-h-0 flex-1 grid-cols-3 gap-24">
        {LIST.map((crate) => (
          <CrateTile key={crate.id} crate={crate} buying={opening !== null} roy={player.profile.roy} onAsk={() => setAsking(crate.id)} />
        ))}
      </div>
      <ConfirmDialog
        open={asked !== null}
        title="Ouvrir ce coffre ?"
        message={asked ? `${titled(asked.name)} : ${formatNumber(asked.price)} ROY` : ""}
        confirmLabel="Ouvrir"
        onConfirm={() => asked && open(asked.id)}
        onClose={() => setAsking(null)}
      />
      {opening ? (
        <CrateOpening
          key={`${opening.crate}:${opening.drops.map((drop) => drop.id).join(",")}`}
          crate={opening.crate}
          drops={opening.drops}
          onCollect={() => setOpening(null)}
        />
      ) : null}
    </Screen>
  )
}
