import { useState } from "react"
import { DIFFICULTY_LIST } from "@/data/difficulties"
import { MODES, MODE_LIST } from "@/data/modes"
import type { DifficultyId } from "@/types/releases"
import type { ModeId } from "@/types/modes"
import { formatNumber } from "@/lib/format"
import { PixelIcon } from "@/components/icons/pixel-icon"
import { Button } from "@/components/ui/button"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { Dialog } from "@/components/ui/dialog"
import { FactList } from "@/components/ui/fact-list"
import { Kicker } from "@/components/ui/kicker"
import { DifficultyTile } from "@/components/game/difficulty-tile"
import { ModeCard } from "@/components/game/mode/card"

export interface NewRunDialogProps {
  open: boolean
  onClose: () => void
  level: number
  hasRun: boolean
  onDeploy: (difficulty: DifficultyId, mode: ModeId) => void
}

/** The modes a player alone may start: those with waves; the one kept for others is shown, out of reach. */
const ALONE = MODE_LIST.filter((mode) => mode.waves !== null)

/** The deployment, alone: the mode (the kingdom; the rapid assault shown where it belongs, with others), the difficulty among those the level opens, the kit, and the jump. */
export const NewRunDialog = ({ open, onClose, level, hasRun, onDeploy }: NewRunDialogProps) => {
  const [picked, setPicked] = useState<DifficultyId>("normal")
  const [mode, setMode] = useState<ModeId>("kingdom")
  const [confirm, setConfirm] = useState(false)
  const difficulty = DIFFICULTY_LIST.find((item) => item.id === picked) ?? DIFFICULTY_LIST[1]!
  const chosen = MODES[mode]
  const deploy = () => {
    setConfirm(false)
    onDeploy(picked, mode)
  }
  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (!next) onClose()
        }}
        size="full"
        title="Déploiement"
        description="Le mode, la difficulté, et le saut."
        footer={
          <>
            <Button onClick={onClose}>Annuler</Button>
            <Button variant="primary" icon="play" onClick={() => (hasRun ? setConfirm(true) : deploy())}>
              Déployer
            </Button>
          </>
        }
      >
        <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-24">
          <div role="radiogroup" aria-label="Mode de jeu" className="flex flex-col gap-12">
            {ALONE.map((entry) => (
              <ModeCard
                key={entry.id}
                mode={entry}
                selected={entry.id === mode}
                locked={entry.solo ? undefined : "Réservé au multijoueur"}
                onSelect={entry.solo ? () => setMode(entry.id) : undefined}
              />
            ))}
          </div>
          <div className="flex flex-col gap-16">
            <div role="radiogroup" aria-label="Difficulté" className="grid grid-cols-2 gap-12">
              {DIFFICULTY_LIST.map((item) => (
                <DifficultyTile key={item.id} difficulty={item} selected={item.id === picked} level={level} onSelect={() => setPicked(item.id)} />
              ))}
            </div>
            <div className="grid grid-cols-2 gap-24">
              <div className="flex flex-col gap-10">
                <Kicker>Équipement de départ</Kicker>
                <ul className="flex flex-col gap-8">
                  {difficulty.start.map((weapon, index) => (
                    <li key={weapon} className="flex items-center gap-10 text-md text-text">
                      <PixelIcon name={index === 0 ? "rifle" : "target"} className="text-text-faint" />
                      {weapon}
                      <span className="ml-auto font-pixel text-2xs tracking-[var(--track)] text-text-faint uppercase">
                        {index === 0 ? "Principale" : "Poing"}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
              <FactList
                columns={1}
                facts={[
                  { label: "Mode", value: chosen.name },
                  { label: "Vagues", value: formatNumber(chosen.waves ?? 0) },
                  { label: "Carte", value: chosen.maps[0]?.name ?? "" },
                  { label: "Score", value: `×${difficulty.scoreMul}` },
                  { label: "Joueurs", value: chosen.players },
                ]}
              />
            </div>
          </div>
        </div>
      </Dialog>
      <ConfirmDialog
        open={confirm}
        tone="danger"
        title="Abandonner la partie en cours ?"
        message="La partie en cours sera perdue. Cette action est irréversible."
        confirmLabel="Abandonner"
        onConfirm={deploy}
        onClose={() => setConfirm(false)}
      />
    </>
  )
}
