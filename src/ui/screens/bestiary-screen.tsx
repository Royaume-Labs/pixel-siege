import { useState, type CSSProperties } from 'react'
import { PageScreen } from '../components/page-screen.tsx'
import { Panel } from '../components/panel.tsx'
import type { ScreenVeil } from '../components/screen.tsx'
import { TextField } from '../components/text-field.tsx'
import { ZombiePortrait } from '../components/zombie-portrait.tsx'
import type { BestiaryEntry, DiscoveredZombie } from './bestiary-types.ts'
import { formatNumber } from './hud-format.ts'

export interface BestiaryScreenProps {
  zombies: readonly BestiaryEntry[]
  /** Sheet open on arrival. */
  initialId?: string
  veil?: ScreenVeil
  onBack: () => void
}

const rarityStyle = (color: string) => ({ '--rarity': color }) as CSSProperties

const unique = (values: string[]) => [...new Set(values)]

/** Zombies met so far, and the sheet of each one. */
export function BestiaryScreen({
  zombies,
  initialId,
  veil,
  onBack,
}: BestiaryScreenProps) {
  const [openId, setOpenId] = useState(initialId)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [rarity, setRarity] = useState('')

  const known = zombies.filter((zombie) => zombie.discovered)
  const open = known.find(({ id }) => id === openId)
  if (open) {
    return (
      <ZombieSheet
        zombie={open}
        veil={veil}
        onBack={() => setOpenId(undefined)}
      />
    )
  }

  const filtered = Boolean(search || category || rarity)
  const wanted = search.trim().toLocaleLowerCase('fr')
  const shown = filtered
    ? known.filter(
        (zombie) =>
          zombie.name.toLocaleLowerCase('fr').includes(wanted) &&
          (!category || zombie.category === category) &&
          (!rarity || zombie.rarity === rarity),
      )
    : zombies

  return (
    <PageScreen
      title="BESTIAIRE"
      subtitle={`Zombies découverts : ${known.length} / ${zombies.length}`}
      veil={veil}
      wide
      onBack={onBack}
    >
      <div className="bestiary__filters">
        <TextField
          label="Rechercher"
          value={search}
          onChange={(event) => setSearch(event.currentTarget.value)}
        />
        <Filter
          label="Catégorie"
          value={category}
          options={unique(known.map((zombie) => zombie.category))}
          onChange={setCategory}
        />
        <Filter
          label="Rareté"
          value={rarity}
          options={unique(known.map((zombie) => zombie.rarity))}
          onChange={setRarity}
        />
      </div>
      <div className="bestiary__grid">
        {shown.map((zombie) =>
          zombie.discovered ? (
            <Panel
              key={zombie.id}
              as="button"
              type="button"
              className="bestiary__card"
              style={rarityStyle(zombie.color)}
              onClick={() => setOpenId(zombie.id)}
            >
              <ZombiePortrait image={zombie.image} name={zombie.name} />
              <span className="bestiary__name">{zombie.name}</span>
              <span className="bestiary__rarity">{zombie.rarity}</span>
              <span className="bestiary__kills">
                {formatNumber(zombie.kills)} tués
              </span>
            </Panel>
          ) : (
            <Panel
              key={zombie.id}
              className="bestiary__card bestiary__card--locked"
              aria-label={`${zombie.name}, non découvert`}
            >
              <svg
                className="bestiary__silhouette"
                viewBox="0 0 12 16"
                aria-hidden="true"
              >
                <path d="M4 0h4v4H4zM2 5h8v6H9V8H8v8H6.5v-4h-1v4H4V8H3v3H2z" />
              </svg>
              <span className="bestiary__name">{zombie.name}</span>
            </Panel>
          ),
        )}
      </div>
    </PageScreen>
  )
}

function Filter({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: string
  options: readonly string[]
  onChange: (value: string) => void
}) {
  return (
    <label className="ui-field">
      {label}
      <select
        className="ui-field__input ui-panel"
        value={value}
        onChange={(event) => onChange(event.currentTarget.value)}
      >
        <option value="">Tout</option>
        {options.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
    </label>
  )
}

function Lines({ title, lines }: { title: string; lines: readonly string[] }) {
  return (
    <section>
      <h3>{title}</h3>
      {lines.length ? (
        lines.map((line) => <p key={line}>{line}</p>)
      ) : (
        <p>Aucune</p>
      )}
    </section>
  )
}

function ZombieSheet({
  zombie,
  veil,
  onBack,
}: {
  zombie: DiscoveredZombie
  veil?: ScreenVeil
  onBack: () => void
}) {
  return (
    <PageScreen
      title={zombie.name.toLocaleUpperCase('fr')}
      subtitle={`${zombie.rarity} · ${zombie.category}`}
      veil={veil}
      wide
      onBack={onBack}
    >
      <div className="sheet" style={rarityStyle(zombie.color)}>
        <Panel className="sheet__identity">
          <ZombiePortrait image={zombie.image} name={zombie.name} turning />
          <p>{zombie.description}</p>
          <p className="bestiary__kills">
            Éliminés : {formatNumber(zombie.kills)}
          </p>
        </Panel>
        <Panel className="sheet__stats">
          <h3>Combat</h3>
          <dl>
            {zombie.stats.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          <Lines title="Comportement" lines={[zombie.behaviour]} />
          <Lines title="Apparition" lines={[zombie.spawn]} />
        </Panel>
        <Panel className="sheet__attacks">
          <h3>Attaques</h3>
          {zombie.attacks.map((attack) => (
            <div key={attack.name} className="sheet__attack">
              <strong>{attack.name}</strong>
              <span>{attack.details}</span>
              <p>{attack.description}</p>
            </div>
          ))}
          <Lines title="Capacités" lines={zombie.abilities} />
          <Lines title="Faiblesses" lines={zombie.weaknesses} />
          <Lines title="Résistances" lines={zombie.resistances} />
          <Lines title="Immunités" lines={[]} />
        </Panel>
      </div>
    </PageScreen>
  )
}
