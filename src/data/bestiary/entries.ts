import { GOLD_ZOMBIE_KIND } from "@/game/data/zombies/gold"
import { anatomyOf } from "@/game/data/wounds"
import { ZOMBIE_FAMILIES, ZOMBIE_ROSTER } from "@/data/bestiary/roster"
import { isZombieKind, MAX_HIT_SHARE, zombieSheet, type ZombieSheet } from "@/data/bestiary/sheet"
import { share } from "@/lib/format"
import type { BestiaryEntry, BestiaryRecord, DiscoveredZombie, LockedZombie, ZombieGauge, ZombieStat } from "@/types/bestiary"

/**
 * What a kill pays at the end of the wave, drawn by the server; the gilded
 * body of the treasury pays what the kingdom's coffers hold, up to 500. The
 * game's data keeps no table of it: these are the interface's own.
 */
const LOOT_MAX = 10
const GOLD_LOOT_MAX = 500

/** A figure as the game writes it: French separators, one decimal at most. */
const number = (value: number) => value.toLocaleString("fr-FR", { maximumFractionDigits: 1 })

const range = (min: number, max: number) => (min === max ? number(min) : `${number(min)} à ${number(max)}`)

/** Where the portrait sheet of a zombie stands: sixteen views side by side. */
export const portraitOf = (id: string) => `/assets/bestiary/${id}.webp`

/** Where the model of a zombie stands. */
export const modelOf = (id: string) => `/assets/models/enemies/${id}.glb`

type Blow = ZombieSheet["attacks"][number]

/** The figure each gauge reads on a sheet. */
const GAUGES: Readonly<Record<ZombieGauge, (sheet: ZombieSheet) => number>> = {
  health: (sheet) => sheet.hpMax,
  damage: (sheet) => sheet.damageMax,
  speed: (sheet) => sheet.speed,
  rate: (sheet) => sheet.attackRate,
  reach: (sheet) => sheet.reach,
}

/** The worst of the roster on each gauge: the figure a share is taken against. */
const worstOf = (sheets: readonly ZombieSheet[]): Readonly<Record<ZombieGauge, number>> => ({
  health: Math.max(...sheets.map(GAUGES.health)),
  damage: Math.max(...sheets.map(GAUGES.damage)),
  speed: Math.max(...sheets.map(GAUGES.speed)),
  rate: Math.max(...sheets.map(GAUGES.rate)),
  reach: Math.max(...sheets.map(GAUGES.reach)),
})

/** What a blow does to the player it throws: it launches, or only pushes. */
const thrown = (attack: Blow) => {
  if (attack.launches) return "vous projette"
  return attack.pushes ? "vous repousse" : null
}

/** The figures of a blow on one line. */
const detailsOf = (attack: Blow) =>
  [`${number(attack.damage)} dégâts`, `${number(attack.reach)} m`, `${number(attack.cooldown)} s`, thrown(attack)].filter((line) => line !== null).join(" · ")

/** The bestiary as the interface shows it, built from the sheets of the game and from what this browser has met. */
export const bestiaryEntries = ({ kills, bestWave }: BestiaryRecord): BestiaryEntry[] => {
  const sheets = ZOMBIE_ROSTER.flatMap((entry) => (isZombieKind(entry.id) ? [{ entry, sheet: zombieSheet(entry.id, bestWave) }] : []))
  const worst = worstOf(sheets.map(({ sheet }) => sheet))

  const stat = (label: string, value: string, figure: number, gauge: ZombieGauge | null = null): ZombieStat => ({
    label,
    value,
    gauge,
    share: gauge ? share(figure, worst[gauge]) : 0,
  })

  const discovered = sheets
    .filter(({ entry }) => Object.hasOwn(kills, entry.id))
    .map(({ entry, sheet }): DiscoveredZombie => {
      const { category, rarity, tone } = ZOMBIE_FAMILIES[entry.family]
      return {
        id: entry.id,
        discovered: true,
        name: entry.name,
        family: entry.family,
        category,
        rarity,
        tone,
        image: portraitOf(entry.id),
        kills: kills[entry.id] ?? 0,
        description: sheet.lore.description,
        behaviour: sheet.lore.behaviour,
        stats: [
          stat("Points de vie", range(sheet.hpMin, sheet.hpMax), sheet.hpMax, "health"),
          stat("Dégâts par coup", range(sheet.damageMin, sheet.damageMax), sheet.damageMax, "damage"),
          stat("Vitesse", `${number(sheet.speed)} m/s`, sheet.speed, "speed"),
          stat("Attaques par seconde", number(sheet.attackRate), sheet.attackRate, "rate"),
          stat("Détection", `${number(sheet.detection)} m`, sheet.detection),
          stat("Portée", `${number(sheet.reach)} m`, sheet.reach, "reach"),
          stat("Récupération", `${number(sheet.cooldown)} s`, sheet.cooldown),
        ],
        loot: { min: 1, max: entry.id === GOLD_ZOMBIE_KIND ? GOLD_LOOT_MAX : LOOT_MAX },
        score: sheet.reward,
        attacks: sheet.attacks.map((attack) => ({ name: attack.name, description: attack.description, details: detailsOf(attack) })),
        abilities: sheet.lore.abilities,
        // A body that keeps no head of its own, the king and his tiger, is shot at the same price everywhere.
        weaknesses: anatomyOf(entry.id).head ? [`Tir à la tête : dégâts × ${number(sheet.headshot)}`] : [],
        resistances: [...sheet.lore.resistances, `Un coup retire au plus ${number(MAX_HIT_SHARE * 100)} % de sa vie.`],
        spawn: sheet.lore.spawn,
      }
    })

  // By name, so that nothing tells the order of arrival.
  const locked = ZOMBIE_ROSTER.filter(({ id }) => !Object.hasOwn(kills, id))
    .map(({ id, name, family }): LockedZombie => ({ id, discovered: false, name, family }))
    .sort((one, other) => one.name.localeCompare(other.name, "fr"))

  return [...discovered, ...locked]
}

export const isDiscovered = (entry: BestiaryEntry): entry is DiscoveredZombie => entry.discovered
