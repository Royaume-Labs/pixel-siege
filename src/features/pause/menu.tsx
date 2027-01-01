import { useMemo, useState, type ReactNode } from "react"
import { createPortal } from "react-dom"
import type { PausePage } from "@/app/providers/pause-provider"
import { usePlayer } from "@/app/providers/player-provider"
import { DIFFICULTIES } from "@/data/difficulties"
import { MODES } from "@/data/modes"
import { formatAgo, formatDuration, formatNumber } from "@/lib/format"
import { Button } from "@/components/ui/button"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { FactList } from "@/components/ui/fact-list"
import { Kicker } from "@/components/ui/kicker"
import { Panel } from "@/components/ui/panel"
import { useToast } from "@/components/ui/toast-provider"
import { QuestCard } from "@/components/game/quest-card"

export interface PauseMenuProps {
  page: PausePage
  onGo: (page: PausePage) => void
  onClose: () => void
  /** The pages of the menus the pause holds; the HUD is arranged through its dock. */
  pages: Readonly<Record<Exclude<PausePage, "menu">, ReactNode>>
}

/**
 * The pause over the frozen run, as the old one stood: the scene still there behind, greyed, blurred and darkened; the menu on the left,
 * the quests of the day and of the week on the right. A page of the menus takes the whole of it, over the same scene; the HUD being arranged
 * keeps the scene clear, with the tools along its bottom.
 */
export const PauseMenu = ({ page, onGo, onClose, pages }: PauseMenuProps) => {
  const player = usePlayer()
  const { toast } = useToast()
  const [asking, setAsking] = useState(false)
  const { run, quests } = player
  const daily = useMemo(() => quests.slots.filter((slot) => slot.cadence === "daily"), [quests])
  const weekly = useMemo(() => quests.slots.filter((slot) => slot.cadence === "weekly"), [quests])
  // The pause covers the bar of the menus too: its pages and its quests start under it, where a screen would.
  const underBar = { top: "calc(var(--bar-height) + 24 * var(--ui-unit))" }
  const pagePad = { paddingTop: "calc(var(--bar-height) + 24 * var(--ui-unit))" }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={page === "menu" ? "Pause" : undefined}
      className={`fixed inset-0 z-(--z-dialog) animate-fade-in outline-none ${page === "hud" ? "pointer-events-none" : ""}`}
    >
      {page !== "hud" ? (
        <>
          <span
            aria-hidden
            className="absolute inset-0 bg-void/55 backdrop-blur-[calc(3*var(--ui-unit))] backdrop-grayscale motion-reduce:backdrop-blur-none"
          />
          <span aria-hidden className="absolute inset-0 bg-dither" />
        </>
      ) : null}
      {page === "menu" ? (
        <>
          <nav aria-label="Menu de la pause" className="absolute top-1/2 left-32 flex w-[calc(420*var(--ui-unit))] -translate-y-1/2 flex-col gap-20">
            <div className="flex flex-col gap-6">
              <Kicker tone="siege">Pause</Kicker>
              <h2 className="font-display text-4xl leading-none tracking-[var(--track-tight)] text-text uppercase">{run?.mode ?? MODES.kingdom.name}</h2>
              <span className="text-md text-text-dim">
                {run ? `Vague ${formatNumber(run.wave)} / ${formatNumber(run.waveCount)} · ${DIFFICULTIES[run.difficulty].label}` : "Aucune partie en cours"}
              </span>
            </div>
            <div className="flex flex-col gap-8">
              <Button variant="primary" size="lg" block icon="play" onClick={onClose}>
                Reprendre
              </Button>
              <Button size="lg" block icon="gear" onClick={() => onGo("settings")}>
                Paramètres
              </Button>
              <Button size="lg" block icon="crosshair" onClick={() => onGo("hud")}>
                Interface du HUD
              </Button>
              <Button size="lg" block icon="rifle" onClick={() => onGo("loadout")}>
                Casier
              </Button>
              <Button size="lg" block icon="news" onClick={() => onGo("updates")}>
                Mises à jour
              </Button>
              <Button size="lg" block variant="danger" icon="warning" disabled={!run} onClick={() => setAsking(true)}>
                Abandonner la partie
              </Button>
            </div>
            <span className="flex items-center gap-8 font-mono text-2xs text-text-faint">
              <span className="border-2 border-line-strong bg-bg-overlay px-6 py-4 leading-none text-text">Échap</span>
              Reprendre
            </span>
          </nav>
          <aside
            aria-label="Quêtes et partie"
            style={underBar}
            className="absolute right-32 flex max-h-[calc(100%-var(--bar-height)-48*var(--ui-unit))] w-[calc(380*var(--ui-unit))] flex-col gap-16"
          >
            <Panel variant="plate" lift padding="md" className="scroll-quiet flex min-h-0 flex-col gap-12 overflow-y-auto">
              <Kicker tone="roy">Quêtes du jour · dans {formatDuration((quests.endsAt - Date.now()) / 1000)}</Kicker>
              <ul className="flex flex-col gap-8">
                {daily.map((slot) => (
                  <li key={slot.id}>
                    <QuestCard quest={slot} compact onClaim={player.claimQuest} />
                  </li>
                ))}
              </ul>
              <Kicker tone="roy">De la semaine</Kicker>
              <ul className="flex flex-col gap-8">
                {weekly.map((slot) => (
                  <li key={slot.id}>
                    <QuestCard quest={slot} compact onClaim={player.claimQuest} />
                  </li>
                ))}
              </ul>
            </Panel>
            {run ? (
              <Panel variant="plate" lift padding="md">
                <FactList
                  columns={2}
                  facts={[
                    { label: "Score", value: formatNumber(run.score), tone: "roy" },
                    { label: "Éliminations", value: formatNumber(run.kills) },
                    { label: "Lancée", value: formatAgo(run.startedAt) },
                    { label: "Joueurs", value: formatNumber(run.players.length) },
                  ]}
                />
              </Panel>
            ) : null}
          </aside>
        </>
      ) : page === "hud" ? (
        <>
          <span
            style={underBar}
            className="px-block pointer-events-auto absolute left-1/2 -translate-x-1/2 px-16 py-8 font-mono text-xs whitespace-nowrap text-text [--px-fill:var(--color-void)] [--px-line:var(--color-line-strong)] px-notch"
          >
            Tirez un bloc pour le déplacer · Échap pour revenir à la pause
          </span>
          <div className="pointer-events-auto absolute inset-x-32 bottom-16">{pages.hud}</div>
        </>
      ) : (
        <div style={pagePad} className="absolute inset-0 flex flex-col px-32 pb-16">
          {pages[page]}
        </div>
      )}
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
