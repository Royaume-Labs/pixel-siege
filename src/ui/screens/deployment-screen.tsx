import { useEffect, useRef } from 'react'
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

const BRIEFINGS = {
  easy: 'Reconnaissance. Ennemis fragiles, butin généreux.',
  normal: 'L’opération telle qu’elle a été planifiée.',
  hard: 'Résistance renforcée. Les réserves se font rares.',
  nightmare: 'Aucune marge d’erreur. Bonne chance.',
}

const STATS = [
  { key: 'count', label: 'Effectifs ennemis' },
  { key: 'health', label: 'Santé ennemie' },
  { key: 'damage', label: 'Dégâts subis' },
  { key: 'loot', label: 'Butin' },
  { key: 'score', label: 'Score' },
]

const multiplier = new Intl.NumberFormat('fr-FR', {
  maximumFractionDigits: 2,
})

/**
 * Setup of a solo run: difficulty, map seed and their briefing.
 *
 * @param {{
 *   difficulties: object[],
 *   difficulty: string,
 *   onDifficultyChange: (id: string) => void,
 *   seed: string,
 *   onSeedChange: (seed: string) => void,
 *   bestScores: { difficulty: string, score: number }[],
 *   onBack: () => void,
 *   onDeploy: () => void,
 * }} props `difficulties`: see `menu-screen.jsx`.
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
}: {
    difficulties: object[]
    difficulty: string
    onDifficultyChange: (id: string) => void
    seed: string
    onSeedChange: (seed: string) => void
    bestScores: { difficulty: string; score: number }[]
    onBack: () => void
    onDeploy: () => void
  }) {
  const formRef = useRef(null)
  const picked = difficulties.find((entry) => entry.id === difficulty)
  const best = bestScores.find((entry) => entry.difficulty === difficulty)

  useEffect(() => formRef.current.querySelector('[data-checked]').focus(), [])
  useEscape(onBack)

  // A radio tile is not a native field: Enter has to submit by hand.
  function handleKeyDown(event: { key: string; target: { role: string }; preventDefault: () => void }) {
    if (event.key !== 'Enter' || event.target.role !== 'radio') return
    event.preventDefault()
    formRef.current.requestSubmit()
  }

  function handleSubmit(event: { preventDefault: () => void }) {
    event.preventDefault()
    onDeploy()
  }

  return (
    <Screen
      label="Déploiement"
      className="menu-screen"
      hints={[
        { keys: '↑ ↓', label: 'Difficulté' },
        { keys: 'Entrée', label: 'Déployer' },
        { keys: 'Échap', label: 'Retour' },
      ]}
    >
      <form
        ref={formRef}
        className="menu-screen__column"
        onSubmit={handleSubmit}
        onKeyDown={handleKeyDown}
      >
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
        <div className="menu-screen__seed">
          <TextField
            label="Seed de la carte"
            placeholder="vide = aléatoire"
            maxLength={16}
            value={seed}
            onChange={(event: { target: { value: string } }) => onSeedChange(event.target.value)}
          />
          <Button onClick={() => onSeedChange(randomSeed())}>ALÉATOIRE</Button>
        </div>
        <Button type="submit" variant="primary">
          DÉPLOYER
        </Button>
        <Button onClick={onBack}>RETOUR</Button>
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
