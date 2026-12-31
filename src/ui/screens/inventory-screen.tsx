/*
 * The inventory of a run, from the pause: the page of a weapon of the casier,
 * read only, with the weapons carried in a column on the left and, at the foot
 * of the column, what the run carries. Two tabs: the weapon, and the mods owned.
 */
import { armIcon } from "@/game/data/kingdom-arms"
import type { HudMod, HudUpdate, HudWeapons } from "@/shared/types/hud"
import type { ModelShowcase } from "@/game/render/model-showcase"
import { useState, type CSSProperties } from "react"
import { BaseTabs } from "@/ui/base/tabs"
import { PageScreen } from "@/ui/components/page-screen"
import { Panel } from "@/ui/components/panel"
import type { ScreenVeil } from "@/ui/components/screen"
import { formatNumber } from "@/ui/screens/hud-format"
import { InventoryMods } from "@/ui/screens/inventory-mods"
import { InventoryWeapon } from "@/ui/screens/inventory-weapon"

export interface InventoryScreenProps {
  /** The weapons carried, by slot, and the slot in hand. */
  weapons: HudWeapons
  /** The mods owned during the run. */
  mods: readonly HudMod[]
  /** Grenades and medkits carried, `null` outside the kingdom. */
  supplies?: HudUpdate["supplies"]
  /** Level of the player, which opens the tunes; absent without a profile. */
  level?: number
  /** A weapon in its skin, shown on its stage. Absent, the stage says the preview is unavailable. */
  createShowcase?: (canvas: HTMLCanvasElement) => Promise<ModelShowcase>
  veil?: ScreenVeil
  onBack: () => void
}

const TABS = ["ARME", "MODS"] as const

/** What the run carries besides its weapons, as the HUD counts it. */
const SUPPLIES = [
  { key: "grenade", label: "Grenades" },
  { key: "medkit", label: "Soins" },
] as const

const tint = (color: string) => ({ "--rarity": color }) as CSSProperties

export const InventoryScreen = ({ weapons, mods, supplies, level, createShowcase, veil, onBack }: InventoryScreenProps) => {
  const { items, activeSlot } = weapons
  // The slots that hold a weapon.
  const carried = items.flatMap((weapon, slot) => (weapon ? [slot] : []))
  /** The slot picked or hovered; the one in hand until then. */
  const [picked, setPicked] = useState<number | null>(null)
  const shown = picked ?? activeSlot
  const weapon = items[shown] ?? items[carried[0] ?? activeSlot]
  const [tab, setTab] = useState<string>(TABS[0])

  return (
    <PageScreen title={weapon?.name ?? "Aucune arme"} subtitle="Ce que vous portez" veil={veil} full fill onBack={onBack}>
      <div className="weapon-page inventory">
        <div className="inventory__carried" role="group" aria-label="Armes portées">
          {carried.map((slot) => {
            const held = items[slot]!

            return (
              <Panel
                key={slot}
                as="button"
                type="button"
                className="ui-card locker__card"
                style={tint(held.rarity.color)}
                aria-pressed={slot === shown}
                onClick={() => setPicked(slot)}
                onPointerEnter={() => setPicked(slot)}
                onFocus={() => setPicked(slot)}
              >
                <img className="inventory__icon" src={armIcon(held.model)} alt="" />
                <span className="ui-card__title">{held.name}</span>
                <span className="ui-card__description" style={{ color: held.rarity.color }}>
                  {held.rarity.name}
                </span>
                {held.magazine !== undefined && (
                  <span className="ui-card__description">
                    {formatNumber(held.magazine)} / {formatNumber(held.reserve ?? 0)}
                  </span>
                )}
                {slot === activeSlot && <kbd className="ui-kbd">{slot + 1}</kbd>}
              </Panel>
            )
          })}
          {supplies && (
            <div className="inventory__supplies">
              {SUPPLIES.map(({ key, label }) => (
                <Panel key={key} className="inventory__supply" aria-label={`${label} : ${formatNumber(supplies[key])}`}>
                  <img src={`/assets/ui/stations/${key}.png`} alt="" />
                  <strong className="hud-figure">{formatNumber(supplies[key])}</strong>
                </Panel>
              ))}
            </div>
          )}
        </div>
        <BaseTabs
          value={tab}
          onValueChange={setTab}
          tabs={[
            { label: TABS[0], content: weapon && <InventoryWeapon weapon={weapon} level={level} createShowcase={createShowcase} /> },
            { label: TABS[1], content: <InventoryMods mods={mods} /> },
          ]}
        />
      </div>
    </PageScreen>
  )
}
