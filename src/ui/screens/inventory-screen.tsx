import type { ScreenVeil } from '../components/screen.tsx'
import type { HudWeapon } from './hud-types.ts'
import { useState } from 'react'
import { Button } from '../components/button.tsx'
import { PageScreen } from '../components/page-screen.tsx'
import { Panel } from '../components/panel.tsx'
import { StatBar } from '../components/stat-bar.tsx'

export interface PickedMod {
  id: string
  name: string
  desc: string
}

export interface InventoryScreenProps {
  weapons: (Omit<HudWeapon, 'model'> & { model?: string })[]
  mods: readonly PickedMod[]
  veil?: ScreenVeil
  onTrophies?: () => void
  onBack: () => void
}

/**
 * Weapons carried and mods picked during the run.
 */
export function InventoryScreen({
  weapons,
  mods,
  veil,
  onTrophies,
  onBack,
}: InventoryScreenProps) {
  const [picked, setPicked] = useState(0)
  const weapon = weapons[picked]
  return (
    <PageScreen
      title="INVENTAIRE"
      subtitle="Ce que vous portez"
      veil={veil}
      wide
      onBack={onBack}
    >
      <h2 className="ui-section">Armes</h2>
      <div className="arsenal">
        <div className="arsenal__list">
          {weapons.map((entry, index) => (
            <Panel
              as="button"
              type="button"
              key={entry.name}
              className="ui-card ui-tile"
              style={{ borderTopColor: entry.rarity.color }}
              aria-pressed={index === picked}
              onClick={() => setPicked(index)}
              onFocus={() => setPicked(index)}
            >
              <span className="ui-card__title">{entry.name}</span>
              <span
                className="ui-card__description"
                style={{ color: entry.rarity.color }}
              >
                {entry.rarity.name}
              </span>
            </Panel>
          ))}
        </div>
        {weapon && (
          <Panel className="arsenal__detail">
            {weapon.model && (
              <img
                className="arsenal__preview"
                src={`${import.meta.env.BASE_URL}assets/models/weapons/previews/${weapon.model}.png`}
                alt=""
              />
            )}
            <span className="ui-card__description">{weapon.type}</span>
            {weapon.magazine !== undefined && (
              <span className="ui-card__description">
                Munitions {weapon.magazine} / {weapon.reserve}
              </span>
            )}
            {weapon.stats?.map((stat) => (
              <StatBar
                key={stat.label}
                label={stat.label}
                current={stat.value}
                max={1}
                text={`${Math.round(stat.value * 100)}`}
              />
            ))}
          </Panel>
        )}
      </div>
      <h2 className="ui-section">Mods</h2>
      {mods.length === 0 ? (
        <p className="ui-note">
          Aucun mod. Terminez une vague pour en choisir.
        </p>
      ) : (
        <div className="ui-card-grid">
          {mods.map((mod) => (
            <Panel key={mod.id} className="ui-tile">
              <span className="ui-card__title">{mod.name}</span>
              <span className="ui-card__description">{mod.desc}</span>
            </Panel>
          ))}
        </div>
      )}
      {onTrophies && <Button onClick={onTrophies}>TROPHÉES</Button>}
    </PageScreen>
  )
}
