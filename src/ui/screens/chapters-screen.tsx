import { useEffect, useRef } from 'react'
import { Button } from '../components/button.tsx'
import { CardButton } from '../components/card-button.tsx'
import { Heading } from '../components/heading.tsx'
import { Screen } from '../components/screen.tsx'
import { StatBar } from '../components/stat-bar.tsx'
import { useEscape } from '../hooks/use-escape.ts'
import type { ChapterProgress } from '../hooks/use-chapter-progress.ts'
import { formatNumber } from './hud-format.ts'

export interface ChaptersScreenProps {
  progress: ChapterProgress
  /** Waves of a whole chapter. */
  waves: number
  onPick: () => void
  onBack: () => void
}

/** Places still empty on the shelf of chapters. */
const COMING = [2, 3]

/** The chapter to play, once solo or online has been chosen. */
export function ChaptersScreen({ progress, waves, onPick, onBack }: ChaptersScreenProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  useEffect(() => rootRef.current!.querySelector('button')!.focus(), [])
  useEscape(onBack)

  return (
    <Screen
      label="Chapitres"
      className="ui-screen--centered"
      hints={[
        { keys: 'Entrée', label: 'Choisir' },
        { keys: 'Échap', label: 'Retour' },
      ]}
    >
      <Heading title="CHAPITRES" subtitle="Choisissez votre mission" />
      <div ref={rootRef} className="ui-shop">
        <div className="ui-card-grid ui-card-grid--picks chapters">
          <CardButton
            className="chapters__card"
            title={
              <>
                <img className="chapters__picture" src="/assets/ui/royaume-logo.png" alt="" />
                <span className="ui-heading__kicker">CHAPITRE 1</span>
                Opération Royaume
              </>
            }
            description={
              <>
                <StatBar label="Vague max" current={progress.bestWave} max={waves} text={`${formatNumber(progress.bestWave)} / ${formatNumber(waves)}`} />
                <span className={`chapters__state${progress.completed ? ' chapters__state--done' : ''}`}>
                  {progress.completed ? 'Terminé' : 'En cours'}
                </span>
              </>
            }
            onClick={onPick}
          />
          {COMING.map((number) => (
            <CardButton key={number} className="chapters__card" title={`CHAPITRE ${number}`} description="D’autres arrivent" disabled />
          ))}
        </div>
        <Button className="ui-back" onClick={onBack}>
          RETOUR
        </Button>
      </div>
    </Screen>
  )
}
