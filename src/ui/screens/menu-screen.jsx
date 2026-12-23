import { useState } from 'react'
import { randomSeed } from '../../shared/utils/random-seed.js'
import { Button } from '../components/button.jsx'
import { Heading } from '../components/heading.jsx'
import { OptionGroup } from '../components/option-group.jsx'
import { Screen } from '../components/screen.jsx'
import { TextField } from '../components/text-field.jsx'
import { formatNumber } from './hud-format.js'

const DIFFICULTIES = [
  {
    value: 'easy',
    label: 'FACILE',
    description: 'Pistolet + SMG · ennemis -30% PV · butin x1,5',
  },
  {
    value: 'normal',
    label: 'NORMAL',
    description: 'Pistolet seul · équilibre standard',
  },
  {
    value: 'hard',
    label: 'DIFFICILE',
    description: '+25% ennemis · +20% dégâts · butin réduit',
  },
  {
    value: 'nightmare',
    label: 'CAUCHEMAR',
    description: '+50% ennemis · +40% dégâts · 1 seule trousse',
  },
]

// Each line lists [keys, effect] pairs.
const CONTROLS = [
  [
    ['ZQSD / WASD', 'se déplacer'],
    ['Souris', 'viser'],
    ['Clic gauche', 'tirer'],
  ],
  [
    ['Espace', 'saut'],
    ['Espace ×2', 'SUPER SAUT (écrase les ennemis)'],
    ['Maj', 'boost'],
  ],
  [
    ['1-9 / Molette', 'changer d’arme'],
    ['R', 'recharger'],
    ['E', 'bouclier'],
  ],
  [
    ['F', 'ouvrir coffre / caisse'],
    ['V', 'vue 1re / 3e personne'],
    ['Échap / P', 'PAUSE'],
    ['M', 'son'],
  ],
]

/**
 * Home screen: controls, world seed, difficulty and the start of a run.
 *
 * @param {{
 *   onPlay: (choice: { seed: string, difficulty: string }) => void,
 *   bestScores?: { difficulty: string, score: number }[],
 * }} props `difficulty` in `bestScores` is one of the difficulty ids.
 */
export function MenuScreen({ onPlay, bestScores = [] }) {
  const [seed, setSeed] = useState('')
  const [difficulty, setDifficulty] = useState('normal')

  function handleSubmit(event) {
    event.preventDefault()
    onPlay({ seed: seed.trim().toUpperCase() || randomSeed(), difficulty })
  }

  return (
    <Screen label="Menu principal" className="menu-screen">
      <Heading
        level={1}
        title={
          <>
            PIXEL SIEGE <span className="ui-title__accent">3D</span>
          </>
        }
        subtitle="Refonte 3D · cartes 64×64 · armes à butin · difficulté · pause"
      />
      <ul className="menu-screen__controls" aria-label="Commandes">
        {CONTROLS.map((line) => (
          <li key={line[0][0]}>
            {line.map(([keys, effect]) => (
              <span key={keys} className="menu-screen__control">
                <kbd className="ui-kbd">{keys}</kbd> {effect}
              </span>
            ))}
          </li>
        ))}
      </ul>
      <form onSubmit={handleSubmit}>
        <div className="menu-screen__seed">
          <TextField
            label="SEED"
            placeholder="vide = aléatoire"
            maxLength={16}
            value={seed}
            onChange={(event) => setSeed(event.target.value)}
          />
          <Button size="small" onClick={() => setSeed(randomSeed())}>
            ALÉATOIRE
          </Button>
        </div>
        <OptionGroup
          legend="Difficulté"
          options={DIFFICULTIES}
          value={difficulty}
          onChange={setDifficulty}
        />
        <Button type="submit" variant="primary" className="menu-screen__play">
          JOUER
        </Button>
      </form>
      <p className="menu-screen__scores">
        {bestScores.length === 0
          ? 'Aucun record enregistré pour le moment'
          : bestScores
              .map(
                (best) =>
                  `${DIFFICULTIES.find((d) => d.value === best.difficulty).label} : ${formatNumber(best.score)}`,
              )
              .join(' · ')}
      </p>
    </Screen>
  )
}
