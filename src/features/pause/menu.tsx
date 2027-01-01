import { useEffect, useMemo, useState } from "react"
import { createPortal } from "react-dom"
import { usePlayer } from "@/app/providers/player-provider"
import { navigate } from "@/app/router/navigation"
import { DIFFICULTIES } from "@/data/difficulties"
import { formatAgo, formatDuration, formatNumber } from "@/lib/format"
import { popOverlay, pushOverlay } from "@/hooks/use-escape"
import { Button } from "@/components/ui/button"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { FactList } from "@/components/ui/fact-list"
import { Kicker } from "@/components/ui/kicker"
import { Panel } from "@/components/ui/panel"
import { Tabs } from "@/components/ui/tabs"
import { useToast } from "@/components/ui/toast-provider"
import { QuestCard } from "@/components/game/quest-card"

export interface PauseMenuProps {
  open: boolean
  onClose: () => void
}

const PARTS = [
  { value: "quests", label: "Quêtes", icon: "check" },
  { value: "run", label: "La partie", icon: "target" },
] as const

/** The pause, over the frozen scene: the run and what to do with it on the left; the quests of the day and of the week, or the whole of the run, on the right. */
export const PauseMenu = ({ open, onClose }: PauseMenuProps) => {
  const player = usePlayer()
  const { toast } = useToast()
  const [asking, setAsking] = useState(false)
  const [part, setPart] = useState<string>("quests")
  const { run, quests } = player

  useEffect(() => {
    if (!open) return
    const overlay = Symbol("pause")
    pushOverlay(overlay)
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return
      event.preventDefault()
      onClose()
    }
    document.addEventListener("keydown", onKey)
    return () => {
      popOverlay(overlay)
      document.removeEventListener("keydown", onKey)
    }
  }, [open, onClose])

  const daily = useMemo(() => quests.slots.filter((slot) => slot.cadence === "daily"), [quests])
  const weekly = useMemo(() => quests.slots.filter((slot) => slot.cadence === "weekly"), [quests])
  if (!open) return null

  const facts = run
    ? [
        { label: "Vague", value: `${formatNumber(run.wave)} / ${formatNumber(run.waveCount)}` },
        { label: "Score", value: formatNumber(run.score), tone: "roy" as const },
        { label: "Éliminations", value: formatNumber(run.kills) },
        { label: "Difficulté", value: run ? DIFFICULTIES[run.difficulty].label : "" },
        { label: "Lancée", value: formatAgo(run.startedAt) },
        { label: "Joueurs", value: run.players.map((member) => member.name).join(" · ") },
      ]
    : [{ label: "Partie", value: "Aucune en cours" }]

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Pause"
      className="fixed inset-0 z-[var(--z-dialog)] animate-fade-in overflow-hidden bg-void/70 outline-none"
    >
      <span aria-hidden className="absolute inset-0 bg-dither" />
      <div className="absolute inset-0 flex items-center justify-center p-48">
        <div className="grid max-h-full w-full max-w-[calc(1120*var(--ui-unit))] grid-cols-[calc(320*var(--ui-unit))_minmax(0,1fr)] grid-rows-[minmax(0,1fr)] gap-24">
          <Panel variant="plate" lift padding="lg" className="flex min-h-0 flex-col gap-12">
            <div className="flex flex-col gap-6">
              <Kicker tone="siege">Pause</Kicker>
              <h2 className="font-display text-4xl leading-none tracking-[var(--track-tight)] text-text uppercase">{run?.mode ?? "Opération Royaume"}</h2>
              <span className="text-sm text-text-dim">
                {run ? `Vague ${formatNumber(run.wave)} / ${formatNumber(run.waveCount)} · ${DIFFICULTIES[run.difficulty].label}` : "Aucune partie en cours"}
              </span>
            </div>
            <nav aria-label="Menu de la pause" className="flex flex-col gap-8">
              <Button variant="primary" size="lg" icon="play" onClick={onClose}>
                Reprendre
              </Button>
              <Button
                variant="secondary"
                icon="gear"
                onClick={() => {
                  onClose()
                  navigate("settings")
                }}
              >
                Paramètres
              </Button>
              <Button
                variant="secondary"
                icon="rifle"
                onClick={() => {
                  onClose()
                  navigate("loadout")
                }}
              >
                Casier
              </Button>
              <Button
                variant="secondary"
                icon="news"
                onClick={() => {
                  onClose()
                  navigate("updates")
                }}
              >
                Mises à jour
              </Button>
              <Button variant="danger" icon="warning" disabled={!run} onClick={() => setAsking(true)}>
                Abandonner la partie
              </Button>
            </nav>
            <span className="mt-auto flex items-center gap-8 font-mono text-2xs text-text-faint">
              <span className="border-2 border-line-strong bg-bg-overlay px-6 py-4 leading-none text-text">Échap</span>
              Reprendre
            </span>
          </Panel>
          <Panel variant="plate" lift padding="none" className="flex min-h-0 flex-col overflow-hidden">
            <Tabs label="Ce que la pause montre" look="blocks" value={part} onValueChange={setPart} items={PARTS} className="shrink-0 p-12" />
            <div className="scroll-quiet flex min-h-0 flex-1 flex-col gap-20 overflow-y-auto p-20">
              {part === "quests" ? (
                <>
                  <section className="flex flex-col gap-10">
                    <Kicker tone="siege">Quêtes du jour · dans {formatDuration((quests.endsAt - Date.now()) / 1000)}</Kicker>
                    <ul className="flex flex-col gap-8">
                      {daily.map((slot) => (
                        <li key={slot.id}>
                          <QuestCard quest={slot} compact onClaim={player.claimQuest} />
                        </li>
                      ))}
                    </ul>
                  </section>
                  <section className="flex flex-col gap-10">
                    <Kicker tone="roy">De la semaine</Kicker>
                    <ul className="flex flex-col gap-8">
                      {weekly.map((slot) => (
                        <li key={slot.id}>
                          <QuestCard quest={slot} compact onClaim={player.claimQuest} />
                        </li>
                      ))}
                    </ul>
                  </section>
                </>
              ) : (
                <FactList facts={facts} columns={1} />
              )}
            </div>
          </Panel>
        </div>
      </div>
      <ConfirmDialog
        open={asking}
        title="Abandonner la partie ?"
        message="La vague en cours est perdue ; ce que la partie a rapporté jusqu'ici reste acquis."
        confirmLabel="Abandonner"
        tone="danger"
        onConfirm={() => {
          player.abandonRun()
          setAsking(false)
          onClose()
          toast({ kicker: "Partie", title: "Partie abandonnée", tone: "danger", icon: "warning" })
        }}
        onClose={() => setAsking(false)}
      />
    </div>,
    document.body,
  )
}
