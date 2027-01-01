import { ZOMBIES } from "@/data/bestiary"
import { ZOMBIE_FAMILIES, ZOMBIE_ROSTER } from "@/data/bestiary/roster"
import { MAX_HIT_SHARE, zombieSheet, type ZombieSheet } from "@/data/bestiary/sheet"
import { share } from "@/lib/format"
import type { BestiaryEntry, BestiaryRecord, DiscoveredZombie, LockedZombie, ZombieGauge, ZombieStat } from "@/types/bestiary"

/** The gilded body of the treasury pays what the server draws, up to 500. */
const GOLD_ZOMBIE = "zombie-gold"
const GOLD_LOOT_MAX = 500
const LOOT_MAX = 10

/** A figure as the game writes it: French separators, one decimal at most. */
const number = (value: number) => value.toLocaleString("fr-FR", { maximumFractionDigits: 1 })

const range = (min: number, max: number) => (min === max ? number(min) : `${number(min)} à ${number(max)}`)

/** Where the portrait sheet of a zombie stands: sixteen views side by side. */
export const portraitOf = (id: string) => `/assets/bestiary/${id}.webp`

/** Where the model of a zombie stands. */
export const modelOf = (id: string) => `/assets/models/enemies/${id}.glb`

/** The figure each gauge reads on a sheet. */
const GAUGES: Readonly<Record<ZombieGauge, (sheet: ZombieSheet) => number>> = {
  health: (sheet) => sheet.hpMax,
  damage: (sheet) => sheet.damageMax,
  speed: (sheet) => sheet.speed,
  rate: (sheet) => sheet.attackRate,
  reach: (sheet) => sheet.reach,
}

const GAUGE_ORDER = Object.keys(GAUGES) as ZombieGauge[]

/** The bestiary as the interface shows it, built from the catalogue of the game and from what this browser has met. */
export const bestiaryEntries = ({ kills, bestWave }: BestiaryRecord): BestiaryEntry[] => {
  const sheets = ZOMBIE_ROSTER.flatMap((entry) => {
    const spec = ZOMBIES[entry.id]
    return spec ? [{ entry, spec, sheet: zombieSheet(spec, bestWave) }] : []
  })
  const worst = Object.fromEntries(GAUGE_ORDER.map((gauge) => [gauge, Math.max(...sheets.map(({ sheet }) => GAUGES[gauge](sheet)))])) as Record<
    ZombieGauge,
    number
  >

  const stat = (label: string, value: string, figure: number, gauge: ZombieGauge | null = null): ZombieStat => ({
    label,
    value,
    gauge,
    share: gauge ? share(figure, worst[gauge]) : 0,
  })

  const discovered = sheets
    .filter(({ entry }) => Object.hasOwn(kills, entry.id))
    .map(({ entry, spec, sheet }): DiscoveredZombie => {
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
        description: spec.lore.description,
        behaviour: spec.lore.behaviour,
        stats: [
          stat("Points de vie", range(sheet.hpMin, sheet.hpMax), sheet.hpMax, "health"),
          stat("Dégâts par coup", range(sheet.damageMin, sheet.damageMax), sheet.damageMax, "damage"),
          stat("Vitesse", `${number(sheet.speed)} m/s`, sheet.speed, "speed"),
          stat("Attaques par seconde", number(sheet.attackRate), sheet.attackRate, "rate"),
          stat("Détection", `${number(sheet.detection)} m`, sheet.detection),
          stat("Portée", `${number(sheet.reach)} m`, sheet.reach, "reach"),
          stat("Récupération", `${number(sheet.cooldown)} s`, sheet.cooldown),
        ],
        // What a kill pays at the end of the wave, drawn by the server.
        loot: { min: 1, max: entry.id === GOLD_ZOMBIE ? GOLD_LOOT_MAX : LOOT_MAX },
        score: sheet.reward,
        attacks: sheet.attacks.map((attack) => ({
          name: attack.name,
          description: attack.description,
          details: [
            `${number(attack.damage)} dégâts`,
            `${number(attack.reach)} m`,
            `${number(attack.cooldown)} s`,
            attack.launches ? "vous projette" : attack.pushes ? "vous repousse" : "",
          ]
            .filter(Boolean)
            .join(" · "),
        })),
        abilities: spec.lore.abilities,
        weaknesses: [`Tir à la tête : dégâts × ${number(sheet.headshot)}`],
        resistances: [...spec.lore.resistances, `Un coup retire au plus ${number(MAX_HIT_SHARE * 100)} % de sa vie.`],
        spawn: spec.lore.spawn,
      }
    })

  // By name, so that nothing tells the order of arrival.
  const locked = ZOMBIE_ROSTER.filter(({ id }) => !Object.hasOwn(kills, id))
    .map(({ id, name, family }): LockedZombie => ({ id, discovered: false, name, family }))
    .sort((one, other) => one.name.localeCompare(other.name, "fr"))

  return [...discovered, ...locked]
}

export const isDiscovered = (entry: BestiaryEntry): entry is DiscoveredZombie => entry.discovered
