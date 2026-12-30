/* The armoury of the locker, in the words of the game: what a weapon is, what its levels wait for, and what the workbench answers. */
import { LEVEL_UNLOCKS } from "@/game/data/progression"
import { TUNE_LEVELS, TUNES, tuneCap, tunesOf, type Tunes, type TuneStat } from "@/game/data/stations"
import { WEAPON_PROFILES } from "@/game/data/weapon-profiles"
import { WEAPONS, type WeaponDefinition } from "@/game/data/weapons"
import { PURCHASE_REFUSALS } from "@/ui/hooks/use-purchase"

/** The home has no wave: a level costs what the first wave charges, as the server prices it. */
export const HOME_WAVE = 1

/** The row of a weapon in play, `undefined` for any other id. */
export const weaponOf = (id: string): WeaponDefinition | undefined => WEAPONS.find((weapon) => weapon.id === id)

/** The characteristics a weapon in play can take, in the order of the data. */
export const tunesOfWeapon = (id: string): TuneStat[] => {
  const row = weaponOf(id)
  const can =
    row && WEAPON_PROFILES[id]
      ? tunesOf({
          definition: { stats: row, delivery: WEAPON_PROFILES[id]!.delivery },
        })
      : []

  return (Object.keys(TUNES) as TuneStat[]).filter((stat) => can.includes(stat))
}

/** The level at which a tune opens, as the unlock table says. */
export const tuneLevel = (stat: TuneStat): number | undefined => LEVEL_UNLOCKS.find((row) => row.tunes.includes(stat))?.level

/** Why no level was bought, as the player reads it: the words of the shops, then the two of the workbench. */
export const TUNE_REFUSALS: Readonly<Record<string, string>> = {
  ...PURCHASE_REFUSALS,
  maxed: "Cette arme a atteint son niveau maximum sur ce réglage.",
  locked: "Votre niveau ne permet pas ce réglage.",
}

/** What a characteristic holds when the rarity of the weapon opens no more: the words of the station. */
export const tuneCeiling = (rarity: number): string => (rarity + 1 >= TUNE_LEVELS ? "NIVEAU MAXIMUM" : "PALIER DÉBLOQUÉ PAR LA RARETÉ SUIVANTE")

/** What a kind of weapon is good at, before its numbers. */
const LEADS: Readonly<Record<string, string>> = {
  PISTOLET: "Arme de secours",
  REVOLVER: "Coup lourd de près",
  MITRAILLETTE: "Cadence et mobilité",
  "FUSIL À POMPE": "Dégâts de près",
  "FUSIL D'ASSAUT": "Polyvalente",
  "FUSIL D’ASSAUT": "Polyvalente",
  "FUSIL DE PRÉCISION": "Dégâts au coup",
  MITRAILLEUSE: "Puissance de feu soutenue",
  "MITRAILLEUSE LOURDE": "Puissance de feu soutenue",
  LANCEUR: "Dégâts de zone",
  "LANCE-ROQUETTES": "Dégâts de zone",
  "CANON À RAIL": "Traverse les rangs",
  ARBALÈTE: "Traverse les rangs",
  "CANON TESLA": "Arc en chaîne",
}

const decimal = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 })

/** One line on a weapon: what it is good at, and the numbers that say it. */
export const weaponLine = ({ type, dmg, pellets, mag, cd, melee, thrown, rocket, tesla }: WeaponDefinition): string => {
  if (melee) return `Corps à corps : ${decimal.format(dmg)} dégâts par coup, portée de ${decimal.format(melee.range)} m.`
  if (thrown) return `Arme de jet : ${decimal.format(dmg)} dégâts dans un rayon de ${decimal.format(thrown.radius)} m.`
  if (rocket) return `${LEADS[type] ?? type} : ${decimal.format(rocket.dmg)} dégâts dans un rayon de ${decimal.format(rocket.radius)} m.`
  if (tesla) return `${LEADS[type] ?? type} : ${decimal.format(dmg)} dégâts, ${tesla.chain} cibles en chaîne.`

  const fed = Number.isFinite(mag)

  return `${LEADS[type] ?? type} : ${decimal.format(dmg * pellets)} dégâts par tir, ${Math.round(60 / cd)} tirs par minute${fed ? `, ${mag} balles` : ""}.`
}

/** The levels of workbench a weapon holds out of what its rarity opens, in the order of the data; nothing for a weapon without one. */
export const tunesLine = (tunes: Tunes, rarity: number) =>
  (Object.keys(TUNES) as TuneStat[])
    .filter((stat) => (tunes[stat] ?? 0) > 0)
    .map((stat) => `${TUNES[stat].name} ${new Intl.NumberFormat("fr-FR").format(tunes[stat]!)} / ${new Intl.NumberFormat("fr-FR").format(tuneLimit(rarity))}`)
    .join(" · ")

/** How many levels a weapon holds at most on a characteristic: four, one less per rarity under the last. */
export const tuneLimit = (rarity: number) => Math.min(TUNE_LEVELS, tuneCap(rarity))
