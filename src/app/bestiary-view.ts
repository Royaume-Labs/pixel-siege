/*
 * The bestiary as the interface shows it, built from the game data and from
 * what this browser has met.
 */
import { ZOMBIES, type ZombieKind } from '../game/data/zombies/index.ts'
import { ZOMBIE_FAMILIES, ZOMBIE_ROSTER } from '../game/data/zombies/roster.ts'
import { zombieSheet } from '../game/data/zombies/sheet.ts'
import { MAX_HIT_SHARE } from '../game/data/zombies/spawn-rules.ts'
import { GOLD_ZOMBIE_KIND } from '../game/data/zombies/gold.ts'
import type { BestiaryEntry, LockedZombie } from '../ui/screens/bestiary-types.ts'
import type { BestiaryRecord } from '../ui/hooks/use-bestiary.ts'

const number = (value: number) => value.toLocaleString('fr-FR', { maximumFractionDigits: 1 })

const range = (min: number, max: number) => (min === max ? number(min) : `${number(min)} à ${number(max)}`)

export function bestiaryEntries({ kills, bestWave }: BestiaryRecord): BestiaryEntry[] {
  const known = ZOMBIE_ROSTER.filter(({ id }) => id in kills && Object.hasOwn(ZOMBIES, id))
  const discovered = known.map(({ id, name, family }): BestiaryEntry => {
    const sheet = zombieSheet(id as ZombieKind, bestWave)
    const { category, rarity, color } = ZOMBIE_FAMILIES[family]
    return {
      id,
      discovered: true,
      name,
      category,
      rarity,
      color: `#${color.toString(16).padStart(6, '0')}`,
      image: `${import.meta.env.BASE_URL}assets/ui/bestiary/${id}.webp`,
      kills: kills[id]!,
      description: sheet.lore.description,
      behaviour: sheet.lore.behaviour,
      stats: [
        ['Points de vie', range(sheet.hpMin, sheet.hpMax)],
        ['Dégâts par coup', range(sheet.damageMin, sheet.damageMax)],
        ['Vitesse', `${number(sheet.speed)} m/s`],
        ['Attaques par seconde', number(sheet.attackRate)],
        ['Détection', `${number(sheet.detection)} m`],
        ['Portée', `${number(sheet.reach)} m`],
        ['Récupération', `${number(sheet.cooldown)} s`],
      ],
      // What a kill pays at the end of the wave, drawn by the server; the gilded body up to 500.
      loot: id === GOLD_ZOMBIE_KIND ? { min: 1, max: 500 } : { min: 1, max: 10 },
      score: sheet.reward,
      attacks: sheet.attacks.map((attack) => ({
        name: attack.name,
        description: attack.description,
        details: [
          `${number(attack.damage)} dégâts`,
          `${number(attack.reach)} m`,
          `${number(attack.cooldown)} s`,
          attack.launches ? 'vous projette' : attack.pushes ? 'vous repousse' : '',
        ]
          .filter(Boolean)
          .join(' · '),
      })),
      abilities: sheet.lore.abilities,
      weaknesses: [`Tir à la tête : dégâts × ${number(sheet.headshot)}`],
      resistances: [...sheet.lore.resistances, `Un coup retire au plus ${number(MAX_HIT_SHARE * 100)} % de sa vie.`],
      spawn: sheet.lore.spawn,
    }
  })
  // By name, so that nothing tells the order of arrival.
  const locked = ZOMBIE_ROSTER.filter(({ id }) => !(id in kills))
    .map(({ id, name }): LockedZombie => ({ id, discovered: false, name }))
    .sort((one: LockedZombie, other: LockedZombie) => one.name.localeCompare(other.name, 'fr'))
  return [...discovered, ...locked]
}
