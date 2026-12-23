import { PageScreen } from '../components/page-screen.tsx'
import { Panel } from '../components/panel.tsx'

/**
 * Weapons carried and mods picked during the run.
 *
 * @param {{
 *   weapons: {
 *     name: string,
 *     type: string,
 *     rarity: { name: string, color: string },
 *     magazine?: number,
 *     reserve?: number,
 *   }[],
 *   mods: { id: string, name: string, desc: string }[],
 *   veil?: 'menu' | 'blur' | 'dim',
 *   onBack: () => void,
 * }} props
 */
export function InventoryScreen({ weapons, mods, veil, onBack }: {
    weapons: {
      name: string
      type: string
      rarity: { name: string; color: string }
      magazine?: number
      reserve?: number
    }[]
    mods: { id: string; name: string; desc: string }[]
    veil?: 'menu' | 'blur' | 'dim'
    onBack: () => void
  }) {
  return (
    <PageScreen
      title="INVENTAIRE"
      subtitle="Ce que vous portez"
      veil={veil}
      wide
      onBack={onBack}
    >
      <h2 className="ui-section">Armes</h2>
      <div className="ui-card-grid">
        {weapons.map((weapon) => (
          <Panel
            key={weapon.name}
            className="ui-tile"
            style={{ borderTopColor: weapon.rarity.color }}
          >
            <span className="ui-card__title">{weapon.name}</span>
            <span className="ui-card__description">{weapon.type}</span>
            <span
              className="ui-card__description"
              style={{ color: weapon.rarity.color }}
            >
              {weapon.rarity.name}
            </span>
            {weapon.magazine !== undefined && (
              <span className="ui-card__description">
                Munitions {weapon.magazine} / {weapon.reserve}
              </span>
            )}
          </Panel>
        ))}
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
    </PageScreen>
  )
}
