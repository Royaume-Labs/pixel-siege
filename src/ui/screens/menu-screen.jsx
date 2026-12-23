import { useEffect, useRef, useState } from 'react'
import { randomSeed } from '../../shared/utils/random-seed.js'
import { Button } from '../components/button.jsx'
import { Dialog } from '../components/dialog.jsx'
import { Heading } from '../components/heading.jsx'
import { MenuList } from '../components/menu-list.jsx'
import { OptionGroup } from '../components/option-group.jsx'
import { Panel } from '../components/panel.jsx'
import { Screen } from '../components/screen.jsx'
import { StatBar } from '../components/stat-bar.jsx'
import { TextField } from '../components/text-field.jsx'
import { formatNumber } from './hud-format.js'

// Entries without an `id` handler are screens still to come.
const HOME_ENTRIES = [
  {
    id: 'play',
    label: 'JOUER',
    brief: 'Dix vagues. Une seule vie. Tenez la position.',
  },
  {
    id: 'controls',
    label: 'COMMANDES',
    brief: 'Clavier et souris : tout ce qu’il faut savoir avant le combat.',
  },
  { label: 'PARAMÈTRES' },
  { label: 'RECORDS' },
  { label: 'CRÉDITS' },
]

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

const CONTROLS = [
  ['ZQSD / WASD', 'Se déplacer'],
  ['Souris', 'Viser'],
  ['Clic gauche', 'Tirer'],
  ['Espace', 'Sauter'],
  ['Espace ×2', 'Super saut'],
  ['Maj', 'Boost'],
  ['1-9 / Molette', 'Changer d’arme'],
  ['R', 'Recharger'],
  ['E', 'Bouclier'],
  ['F', 'Ouvrir un coffre'],
  ['V', 'Vue 1re / 3e personne'],
  ['Échap / P', 'Pause'],
  ['M', 'Son'],
]

const multiplier = new Intl.NumberFormat('fr-FR', {
  maximumFractionDigits: 2,
})

/**
 * Home screen and deployment setup of a run.
 *
 * @param {{
 *   difficulties: {
 *     id: string,
 *     label: string,
 *     weapons: string[],
 *     count: number,
 *     health: number,
 *     damage: number,
 *     loot: number,
 *     score: number,
 *   }[],
 *   onPlay: (choice: { seed: string, difficulty: string }) => void,
 *   bestScores?: { difficulty: string, score: number }[],
 * }} props Stats are multipliers of the normal difficulty.
 */
export function MenuScreen({ difficulties, onPlay, bestScores = [] }) {
  const [view, setView] = useState('home')
  const [difficulty, setDifficulty] = useState('normal')
  const [seed, setSeed] = useState('')

  if (view === 'deploy') {
    return (
      <Deployment
        difficulties={difficulties}
        difficulty={difficulty}
        onDifficultyChange={setDifficulty}
        seed={seed}
        onSeedChange={setSeed}
        bestScores={bestScores}
        onBack={() => setView('home')}
        onPlay={() =>
          onPlay({
            seed: seed.trim().toUpperCase() || randomSeed(),
            difficulty,
          })
        }
      />
    )
  }

  return <Home onPlay={() => setView('deploy')} />
}

function Home({ onPlay }) {
  const [focused, setFocused] = useState(HOME_ENTRIES[0])
  const [controlsOpen, setControlsOpen] = useState(false)
  const playRef = useRef(null)
  const actions = { play: onPlay, controls: () => setControlsOpen(true) }

  useEffect(() => playRef.current.focus(), [])

  return (
    <Screen
      label="Menu principal"
      className="menu-screen"
      hints={[
        { keys: '↑ ↓', label: 'Naviguer' },
        { keys: 'Entrée', label: 'Sélectionner' },
      ]}
    >
      <div className="menu-screen__column">
        <Heading
          level={1}
          title={
            <>
              PIXEL SIEGE <span className="ui-title__accent">3D</span>
            </>
          }
          subtitle="Opération Royaume"
        />
        <MenuList label="Menu principal">
          {HOME_ENTRIES.map((entry) => (
            <Button
              key={entry.label}
              ref={entry.id === 'play' ? playRef : undefined}
              variant="nav"
              data-active={focused === entry}
              disabled={!entry.id}
              onClick={actions[entry.id]}
              onFocus={() => setFocused(entry)}
              onMouseEnter={(event) => event.currentTarget.focus()}
            >
              {entry.label}
              {!entry.id && <span className="ui-button__tag">Bientôt</span>}
            </Button>
          ))}
        </MenuList>
      </div>
      <Panel className="menu-screen__brief">
        <h2 className="menu-screen__brief-title">{focused.label}</h2>
        <p>{focused.brief}</p>
      </Panel>
      {controlsOpen && (
        <Dialog
          title="COMMANDES"
          placement="right"
          onClose={() => setControlsOpen(false)}
        >
          <dl className="menu-screen__controls">
            {CONTROLS.map(([keys, effect]) => (
              <div key={keys}>
                <dt>{effect}</dt>
                <dd>
                  <kbd className="ui-kbd">{keys}</kbd>
                </dd>
              </div>
            ))}
          </dl>
          <Button onClick={() => setControlsOpen(false)}>FERMER</Button>
        </Dialog>
      )}
    </Screen>
  )
}

function Deployment({
  difficulties,
  difficulty,
  onDifficultyChange,
  seed,
  onSeedChange,
  bestScores,
  onBack,
  onPlay,
}) {
  const formRef = useRef(null)
  const picked = difficulties.find((entry) => entry.id === difficulty)
  const best = bestScores.find((entry) => entry.difficulty === difficulty)

  useEffect(() => formRef.current.querySelector(':checked').focus(), [])

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape') onBack()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onBack])

  function handleSubmit(event) {
    event.preventDefault()
    onPlay()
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
            onChange={(event) => onSeedChange(event.target.value)}
          />
          <Button size="small" onClick={() => onSeedChange(randomSeed())}>
            ALÉATOIRE
          </Button>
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
