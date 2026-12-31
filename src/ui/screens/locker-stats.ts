/* The numbers of a weapon in the armoury of the locker: its bars, and what each level of workbench changes. */
import { tunePrice } from "@/game/data/pricing"
import { critChance, pierceChance, TUNE_LEVELS, tuneFactor, type Tunes, type TuneStat } from "@/game/data/stations"
import { WEAPONS, type WeaponDefinition } from "@/game/data/weapons"
import type { StatBarProps } from "@/ui/components/stat-bar"
import { formatNumber } from "@/ui/screens/hud-format"
import { HOME_WAVE } from "@/ui/screens/locker-wording"

const decimal = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 })
const whole = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 })
/** Seconds to the hundredth: a level of rechargement moves a pistol's by a few hundredths, which a tenth would hide. */
const seconds = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 })

/** The damage of one shot: a blade sends no pellet, and a blow is the whole damage. */
const shotOf = ({ dmg, pellets }: WeaponDefinition) => dmg * Math.max(1, pellets)

/** What a level of workbench adds to a characteristic, as the station says it. */
export const tuneValue = (weapon: WeaponDefinition, tunes: Tunes, stat: TuneStat): string => {
  const { mag, cd, reload } = weapon

  switch (stat) {
    case "damage":
      return `${whole.format(shotOf(weapon) * tuneFactor(tunes, "damage"))} dégâts`
    case "accuracy":
      return `${Math.round(tuneFactor(tunes, "accuracy") * 100)} % de dispersion`
    case "magazine":
      return Number.isFinite(mag) ? `${formatNumber(Math.round(mag * tuneFactor(tunes, "magazine")))} balles` : "Sans chargeur"
    case "rate":
      return `${formatNumber(Math.round(60 / (cd * tuneFactor(tunes, "rate"))))} T/m`
    case "reload":
      return `${seconds.format((reload || 1) * tuneFactor(tunes, "reload"))} s`
    case "crit":
      return `${Math.round(critChance(tunes) * 100)} % de coups critiques`
    case "pierce":
      return `${Math.round(pierceChance(tunes) * 100)} % de chance de traverser`
    default:
      return ""
  }
}

/** A characteristic now, and one level up: what the next level changes. */
export const changeOf = (id: string, tunes: Tunes, stat: TuneStat): string => {
  const row = WEAPONS.find((weapon) => weapon.id === id)

  if (!row) return ""

  const next = { ...tunes, [stat]: Math.min(TUNE_LEVELS, (tunes[stat] ?? 0) + 1) }

  return `${tuneValue(row, tunes, stat)} → ${tuneValue(row, next, stat)}`
}

/**
 * The bars of a weapon: each one filled to the share of what the weapon
 * reaches with every level bought on it. They move as a level is bought.
 */
export const weaponBars = (weapon: WeaponDefinition, tunes: Tunes): StatBarProps[] => {
  const { mag, ammoMax, reload, spread, moveMul } = weapon
  const shot = shotOf(weapon)
  const now = (stat: TuneStat) => tuneFactor(tunes, stat)
  const best = (stat: TuneStat) => tuneFactor({ [stat]: TUNE_LEVELS }, stat)
  const fed = Number.isFinite(mag)
  const spreadNow = spread * now("accuracy")
  const reloadNow = (reload || 1) * now("reload")

  return [
    { label: "Dégâts", current: shot * now("damage"), max: shot * best("damage"), text: whole.format(shot * now("damage")) },
    {
      label: "Précision",
      current: spread > 0 ? spread * best("accuracy") : 1,
      max: spreadNow || 1,
      text: spread > 0 ? `${Math.round((spreadNow / spread) * 100)} %` : "100 %",
    },
    { label: "Mobilité", current: moveMul ?? 1, max: 1, text: `×${decimal.format(moveMul ?? 1)}` },
    { label: "Maniement", current: 1 / reloadNow, max: 1 / ((reload || 1) * best("reload")), text: `${decimal.format(reloadNow)} s` },
    {
      label: "Chargeur",
      current: fed ? mag * now("magazine") : 0,
      max: fed ? mag * best("magazine") : 1,
      text: fed ? formatNumber(Math.round(mag * now("magazine"))) : "Sans chargeur",
    },
    { label: "Réserve", current: fed ? ammoMax : 0, max: fed ? ammoMax : 1, text: fed ? formatNumber(ammoMax) : "Sans réserve" },
  ]
}

/** The price of one more level at the home, at the price of the station. */
export const homeTunePrice = (
  stat: TuneStat,
  weapon: {
    id: string
    rarity: number
  },
) => tunePrice(stat, weapon, HOME_WAVE)
