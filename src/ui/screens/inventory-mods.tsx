/*
 * The MODS tab of the inventory: the mods owned during the run, a card each,
 * read only: the colour of their rarity on top, their level reached out of
 * their last, their name and what they give.
 */
import type { HudMod } from "@/shared/types/hud"
import type { CSSProperties } from "react"
import { Panel } from "@/ui/components/panel"
import { Tiers } from "@/ui/screens/station-screen"

const tint = (color: string) => ({ "--rarity": color }) as CSSProperties

export const InventoryMods = ({ mods }: { mods: readonly HudMod[] }) => {
  return (
    <div className="inventory__mods">
      {mods.length === 0 ? (
        <p className="ui-note">Aucun mod. Terminez une vague pour en choisir.</p>
      ) : (
        <div className="ui-card-grid" role="list" aria-label="Mods">
          {mods.map((mod) => (
            <Panel key={mod.id} role="listitem" className="ui-card locker__card inventory__mod" style={tint(mod.rarity?.color ?? mod.col)}>
              <span className="ui-card__title">{mod.name}</span>
              <span className="ui-card__description">
                {mod.level !== undefined && mod.levels && <Tiers level={mod.level} levels={mod.levels} />}
                {mod.desc}
              </span>
            </Panel>
          ))}
        </div>
      )}
    </div>
  )
}
