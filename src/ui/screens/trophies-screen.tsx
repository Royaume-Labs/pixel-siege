import type { ScreenVeil } from '../components/screen.tsx'
import { PageScreen } from '../components/page-screen.tsx'
import { Panel } from '../components/panel.tsx'
import { TrophyCup } from '../components/trophy-cup.tsx'
import { formatNumber } from './hud-format.ts'
import { trophyOf } from './trophies.ts'

export interface WeaponTrophy {
  id: string
  name: string
  kills: number
}

export interface TrophiesScreenProps {
  weapons: readonly WeaponTrophy[]
  veil?: ScreenVeil
  onBack: () => void
}

/** One trophy per weapon, the most used first. */
export function TrophiesScreen({ weapons, veil, onBack }: TrophiesScreenProps) {
  const sorted = [...weapons].sort((a, b) => b.kills - a.kills)
  return (
    <PageScreen
      title="TROPHÉES"
      subtitle="Une coupe par arme, à force d’éliminations"
      veil={veil}
      wide
      onBack={onBack}
    >
      <div className="ui-card-grid trophies">
        {sorted.map(({ id, name, kills }) => {
          const { tier, next } = trophyOf(kills)
          return (
            <Panel key={id} className={`ui-tile trophy trophy--${tier.id}`}>
              <TrophyCup tier={tier.id} />
              <span className="ui-card__title">{name}</span>
              <span className="trophy__tier">{tier.name}</span>
              <span className="ui-card__description">
                {formatNumber(kills)}
                {next && ` / ${formatNumber(next.kills)}`}
              </span>
              <span
                className="trophy__bar"
                role="meter"
                aria-label={`Progression ${name}`}
                aria-valuemin={0}
                aria-valuemax={next?.kills ?? kills}
                aria-valuenow={kills}
              >
                <span
                  style={{
                    width: `${next ? (kills / next.kills) * 100 : 100}%`,
                  }}
                />
              </span>
            </Panel>
          )
        })}
      </div>
    </PageScreen>
  )
}
