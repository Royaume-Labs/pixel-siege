import type { BestScore } from './records-screen.tsx'
import { useEffect, useRef, type FormEvent, type KeyboardEvent } from 'react'
import { randomSeed } from '../../shared/utils/random-seed.ts'
import { Button } from '../components/button.tsx'
import { Heading } from '../components/heading.tsx'
import { OptionGroup } from '../components/option-group.tsx'
import { Panel } from '../components/panel.tsx'
import { Screen } from '../components/screen.tsx'
import { StatBar } from '../components/stat-bar.tsx'
import { TextField } from '../components/text-field.tsx'
import { useEscape } from '../hooks/use-escape.ts'
import { formatNumber } from './hud-format.ts'

const BRIEFINGS: Readonly<Record<string, string>> = {
  easy: 'Reconnaissance. Ennemis fragiles, butin généreux.',
  normal: 'L’opération telle qu’elle a été planifiée.',
  hard: 'Résistance renforcée. Les réserves se font rares.',
  nightmare: 'Aucune marge d’erreur. Bonne chance.',
}

const STATS: {
  key: 'count' | 'health' | 'damage' | 'loot' | 'score'
  label: string
}[] = [
  { key: 'count', label: 'Effectifs ennemis' },
  { key: 'health', label: 'Santé ennemie' },
  { key: 'damage', label: 'Dégâts subis' },
  { key: 'loot', label: 'Butin' },
  { key: 'score', label: 'Score' },
]

const multiplier = new Intl.NumberFormat('fr-FR', {
  maximumFractionDigits: 2,
})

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
  seed: string
  onSeedChange: (seed: string) => void
  bestScores: BestScore[]
  onBack: () => void
  onDeploy: () => void
}

/**
 * Setup of a solo run: difficulty, map seed and their briefing.
 *
 * `difficulties`: see `menu-screen.tsx`.
 */
export function DeploymentScreen({
  difficulties,
  difficulty,
  onDifficultyChange,
  seed,
  onSeedChange,
  bestScores,
  onBack,
  onDeploy,
}: DeploymentScreenProps) {
  const formRef = useRef<HTMLFormElement>(null)
  const picked = difficulties.find((entry) => entry.id === difficulty)!
  const best = bestScores.find((entry) => entry.difficulty === difficulty)

  useEffect(
    () =>
      formRef.current!.querySelector<HTMLElement>('[data-checked]')!.focus(),
    [],
  )
  useEscape(onBack)

  // A radio tile is not a native field: Enter has to submit by hand.
  function handleKeyDown(event: KeyboardEvent<HTMLFormElement>) {
    if (
      event.key !== 'Enter' ||
      (event.target as HTMLElement & { role: string }).role !== 'radio'
    )
      return
    event.preventDefault()
    formRef.current!.requestSubmit()
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    onDeploy()
  }

  return (
    <Screen
      label="Déploiement"
      className="menu-screen deployment"
      hints={[
        { keys: '↑ ↓', label: 'Difficulté' },
        { keys: 'Entrée', label: 'Déployer' },
        { keys: 'Échap', label: 'Retour' },
      ]}
    >
      <form ref={formRef} onSubmit={handleSubmit} onKeyDown={handleKeyDown}>
        <Heading title="DÉPLOIEMENT" subtitle="Préparez la mission" />
        <OptionGroup
          legend="Difficulté"
          options={difficulties.map((entry) => ({
            value: entry.id,
            label: entry.label,
          }))}
          value={difficulty}
          onChange={onDifficultyChange}
        />
        <div className="deployment__bar">
          <Button className="ui-back" onClick={onBack}>
            RETOUR
          </Button>
          <div className="menu-screen__seed">
            <TextField
              label="Seed de la carte"
              placeholder="vide = aléatoire"
              maxLength={16}
              value={seed}
              onChange={(event) => onSeedChange(event.target.value)}
            />
            <Button onClick={() => onSeedChange(randomSeed())}>
              ALÉATOIRE
            </Button>
          </div>
          <Button type="submit" variant="primary">
            DÉPLOYER
          </Button>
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
        <p className="menu-screen__line">
          <span>Équipement</span> {picked.weapons.join(' + ')}
        </p>
        <p className="menu-screen__line">
          <span>Record</span> {best ? formatNumber(best.score) : '—'}
        </p>
      </Panel>
    </Screen>
  )
}
