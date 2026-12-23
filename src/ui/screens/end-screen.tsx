import { Button } from '../components/button.tsx'
import { Heading } from '../components/heading.tsx'
import { Screen } from '../components/screen.tsx'
import { formatNumber, formatTime } from './hud-format.ts'

/**
 * End of a run: a full-width victory banner, or the defeat one.
 *
 * @param {{
 *   result: {
 *     victory: boolean,
 *     wave: number,
 *     waveCount: number,
 *     score: number,
 *     kills: number,
 *     time: number,
 *   },
 *   onReplay: () => void,
 *   onMenu: () => void,
 * }} props `time` is in seconds.
 */
export function EndScreen({ result, onReplay, onMenu }: {
    result: {
      victory: boolean
      wave: number
      waveCount: number
      score: number
      kills: number
      time: number
    }
    onReplay: () => void
    onMenu: () => void
  }) {
  const { victory } = result
  const stats = [
    ['Vague', `${result.wave} / ${result.waveCount}`],
    ['Éliminations', formatNumber(result.kills)],
    ['Score', formatNumber(result.score)],
    ['Temps', formatTime(result.time)],
  ]

  return (
    <Screen
      label={victory ? 'Victoire' : 'Défaite'}
      veil="blur"
      className="ui-screen--centered"
    >
      <div
        className={`end-banner end-banner--${victory ? 'victory' : 'defeat'}`}
      >
        <Heading
          level={1}
          title={victory ? 'VICTOIRE' : 'DÉFAITE'}
          subtitle={victory ? 'Le siège est brisé' : 'La position est tombée'}
        />
      </div>
      <dl className="end-stats">
        {stats.map(([label, value]) => (
          <div key={label} className="ui-panel">
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <div className="ui-actions">
        <Button autoFocus variant="primary" onClick={onReplay}>
          REJOUER
        </Button>
        <Button onClick={onMenu}>MENU PRINCIPAL</Button>
      </div>
    </Screen>
  )
}
