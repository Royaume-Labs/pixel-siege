import type { BestScore } from "@/ui/screens/statistics-screen"
import { useEffect, useRef, type FormEvent, type KeyboardEvent } from "react"
import { Button } from "@/ui/components/button"
import { Heading } from "@/ui/components/heading"
import { OptionGroup } from "@/ui/components/option-group"
import { Panel } from "@/ui/components/panel"
import { Screen } from "@/ui/components/screen"
import { StatBar } from "@/ui/components/stat-bar"
import { difficultyImage } from "@/ui/difficulty-image"
import { useEscape } from "@/ui/hooks/use-escape"
import { formatNumber } from "@/ui/screens/hud-format"
import { difficultyLevel, lockedAt } from "@/ui/screens/level-up-wording"

const BRIEFINGS: Readonly<Record<string, string>> = {
  easy: "Reconnaissance. Ennemis fragiles, butin généreux.",
  normal: "L’opération telle qu’elle a été planifiée.",
  hard: "Résistance renforcée. Les réserves se font rares.",
  nightmare: "Aucune marge d’erreur. Bonne chance.",
}

const STATS: {
  key: "count" | "health" | "damage" | "loot" | "score"
  label: string
}[] = [
  { key: "count", label: "Effectifs ennemis" },
  { key: "health", label: "Santé ennemie" },
  { key: "damage", label: "Dégâts subis" },
  { key: "loot", label: "Butin" },
  { key: "score", label: "Score" },
]

const multiplier = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 })

/** Stats are multipliers of the normal difficulty. */
export interface MenuDifficulty {
  id: string
  label: string
  weapons: string[]
  count: number
  health: number
  damage: number
  loot: number
  score: number
}

export interface DeploymentScreenProps {
  difficulties: MenuDifficulty[]
  difficulty: string
  onDifficultyChange: (id: string) => void
  bestScores: BestScore[]
  onBack: () => void
  onDeploy: () => void
  /**
   * The difficulties the level of the player opens; the others are shown
   * shut, with the level that opens them, and cannot be deployed on. Absent
   * without a profile: all of them are open, as before.
   */
  openDifficulties?: readonly string[]
  /**
   * The weapons the class in use carries into the run, by name, for the
   * equipment to say; absent without a profile: the difficulty's own are
   * said, as before.
   */
  loadout?: readonly string[]
}

/**
 * Setup of a solo run: the difficulty and its briefing.
 *
 * `difficulties`: see `menu-screen.tsx`.
 */
export const DeploymentScreen = ({
  difficulties,
  difficulty,
  onDifficultyChange,
  bestScores,
  onBack,
  onDeploy,
  openDifficulties,
  loadout,
}: DeploymentScreenProps) => {
  const formRef = useRef<HTMLFormElement>(null)
  const picked = difficulties.find((entry) => entry.id === difficulty)!
  const best = bestScores.find((entry) => entry.difficulty === difficulty)
  const equipment = loadout ?? picked.weapons
  const shut = (id: string) => openDifficulties !== undefined && !openDifficulties.includes(id)
  const locked = shut(picked.id)
  const lockNote = locked ? `${lockedAt(difficultyLevel(picked.id) ?? 0)} requis pour ${picked.label.toLowerCase()}.` : undefined

  useEffect(() => formRef.current!.querySelector<HTMLElement>("[data-checked]")!.focus(), [])
  useEscape(onBack)

  // A radio tile is not a native field: Enter has to submit by hand.
  const handleKeyDown = (event: KeyboardEvent<HTMLFormElement>) => {
    if (event.key !== "Enter" || (event.target as HTMLElement & { role: string }).role !== "radio") return

    event.preventDefault()
    formRef.current!.requestSubmit()
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()

    if (locked) return

    onDeploy()
  }

  return (
    <Screen
      label="Déploiement"
      className="menu-screen deployment"
      hints={[
        { keys: "↑ ↓", label: "Difficulté" },
        { keys: "Entrée", label: "Déployer" },
        { keys: "Échap", label: "Retour" },
      ]}
    >
      <form ref={formRef} onSubmit={handleSubmit} onKeyDown={handleKeyDown}>
        <Heading title="DÉPLOIEMENT" subtitle="Préparez la mission" />
        <OptionGroup
          legend="Difficulté"
          options={difficulties.map((entry) => {
            const level = difficultyLevel(entry.id)

            return {
              value: entry.id,
              label: entry.label,
              image: difficultyImage(entry.id),
              disabled: shut(entry.id),
              badge: shut(entry.id) && level !== undefined ? lockedAt(level) : undefined,
            }
          })}
          value={difficulty}
          onChange={onDifficultyChange}
        />
        <div className="deployment__bar">
          <Button type="submit" variant="primary" disabled={locked}>
            DÉPLOYER
          </Button>
          {lockNote && (
            <p className="ui-note" role="status">
              {lockNote}
            </p>
          )}
        </div>
      </form>
      <Panel className="menu-screen__brief">
        <h2 className="menu-screen__brief-title">{picked.label}</h2>
        <p>{BRIEFINGS[picked.id]}</p>
        {STATS.map((stat) => (
          <StatBar
            key={stat.key}
            label={stat.label}
            current={picked[stat.key]}
            max={Math.max(...difficulties.map((entry) => entry[stat.key]))}
            text={`×${multiplier.format(picked[stat.key])}`}
          />
        ))}
        <div className="deployment__gear">
          <span className="deployment__info-label">Équipement</span>
          <div className="deployment__weapons">
            {equipment.map((weapon) => (
              <span key={weapon} className="deployment__weapon">
                {weapon}
              </span>
            ))}
          </div>
        </div>
        <p className="menu-screen__line deployment__record">
          <span>Record</span> <b>{best ? formatNumber(best.score) : "aucun"}</b>
        </p>
      </Panel>
    </Screen>
  )
}
