/*
 * The bestiary of the survival mode: every variant, its family and the wave it
 * unlocks at. A variant spawns once it has a model and a `ZombieSpec` in
 * `ZOMBIES`, under the same id.
 */
import { deepFreeze } from '../../../shared/utils/deep-freeze.ts'

export type ZombieFamilyId =
  'base' | 'mutation' | 'elemental' | 'advanced' | 'extreme' | 'exceptional'

export interface ZombieFamily {
  /** Display names (French). */
  category: string
  rarity: string
  color: number
  /** How often one of its variants is drawn against the others. */
  weight: number
}

export const ZOMBIE_FAMILIES: Readonly<Record<ZombieFamilyId, ZombieFamily>> =
  deepFreeze({
    base: {
      category: 'Infecté',
      rarity: 'Commun',
      color: 0xb9b9c2,
      weight: 0,
    },
    mutation: {
      category: 'Première mutation',
      rarity: 'Peu commun',
      color: 0x5fd36a,
      weight: 10,
    },
    elemental: {
      category: 'Élémentaire et organique',
      rarity: 'Rare',
      color: 0x4aa8ff,
      weight: 8,
    },
    advanced: {
      category: 'Mutation avancée',
      rarity: 'Épique',
      color: 0xb45cff,
      weight: 6,
    },
    extreme: {
      category: 'Mutation extrême',
      rarity: 'Légendaire',
      color: 0xffa53a,
      weight: 4,
    },
    exceptional: {
      category: 'Exceptionnelle',
      rarity: 'Mythique',
      color: 0xff4a5a,
      weight: 2,
    },
  })

export interface RosterEntry {
  id: string
  /** Display name (French). */
  name: string
  family: ZombieFamilyId
  /** First wave it may spawn in. Never shown to the player. */
  unlockWave: number
}

type Line = [id: string, name: string, unlockWave: number]

const family = (id: ZombieFamilyId, lines: Line[]): RosterEntry[] =>
  lines.map(([slug, name, unlockWave]) => ({
    id: `zombie-${slug}`,
    name,
    family: id,
    unlockWave,
  }))

export const ZOMBIE_ROSTER: readonly RosterEntry[] = deepFreeze([
  ...family('base', [['standard', 'Zombie', 1]]),
  ...family('mutation', [
    ['runner', 'Zombie rapide', 1],
    ['screamer', 'Zombie hurleur', 5],
    ['fleshy', 'Zombie charnel', 10],
    ['lacerated', 'Zombie lacéré', 15],
    ['putrid', 'Zombie putride', 20],
    ['bony', 'Zombie osseux', 25],
    ['crawling', 'Zombie rampant', 30],
    ['blind', 'Zombie aveugle', 35],
    ['bloated', 'Zombie boursouflé', 40],
    ['skinned', 'Zombie écorché', 45],
    ['egg-sacs', 'Zombie couveur', 48],
  ]),
  ...family('elemental', [
    ['frozen', 'Zombie givré', 51],
    ['burnt', 'Zombie incendié', 58],
    ['burning', 'Zombie embrasé', 61],
    ['fungal', 'Zombie fongique', 65],
    ['thorny', 'Zombie épineux', 72],
    ['vegetal', 'Zombie végétal', 79],
    ['parasite', 'Zombie parasité', 86],
    ['root', 'Zombie enraciné', 89],
    ['slimy', 'Zombie glaireux', 93],
    ['winged', 'Zombie ailé', 100],
    ['cracked-ice', 'Zombie de glace fêlée', 104],
    ['aquatic', 'Zombie aquatique', 107],
    ['blooming', 'Zombie fleuri', 114],
    ['sandy', 'Zombie sableux', 121],
    ['ashen', 'Zombie cendreux', 128],
    ['dune', 'Zombie dunaire', 135],
    ['swamp', 'Zombie marécageux', 142],
    ['cracked', 'Zombie fissuré', 146],
  ]),
  ...family('advanced', [
    ['armored', 'Zombie blindé', 151],
    ['toxic', 'Zombie toxique', 159],
    ['corrupted', 'Zombie corrompu', 167],
    ['gel', 'Zombie gélatineux', 171],
    ['electric', 'Zombie électrique', 175],
    ['radioactive', 'Zombie radioactif', 183],
    ['crystal', 'Zombie cristallin', 191],
    ['geode', 'Zombie géode', 199],
    ['mycelium', 'Zombie mycélien', 207],
    ['volcanic', 'Zombie volcanique', 215],
    ['tar', 'Zombie goudronneux', 223],
    ['resin', 'Zombie résineux', 231],
    ['magnetic', 'Zombie magnétique', 239],
    ['biochemical', 'Zombie biochimique', 247],
    ['hybrid', 'Zombie hybride', 255],
    ['regenerating', 'Zombie régénérant', 263],
    ['hive', 'Zombie ruche', 267],
    ['swarm', 'Zombie essaim', 271],
    ['devourer', 'Zombie dévoreur', 279],
    ['serpent', 'Zombie serpentin', 287],
  ]),
  ...family('extreme', [
    ['mutant', 'Zombie mutant', 301],
    ['gravel', 'Zombie de gravats', 306],
    ['metamorph', 'Zombie métamorphe', 311],
    ['polymorph', 'Zombie polymorphe', 316],
    ['necrotic', 'Zombie nécrotique', 321],
    ['horned', 'Zombie cornu', 326],
    ['insectoid', 'Zombie insectoïde', 331],
    ['cave', 'Zombie cavernicole', 336],
    ['coral', 'Zombie corallien', 341],
    ['lithic', 'Zombie lithique', 346],
    ['scrap', 'Zombie ferraille', 351],
    ['industrial', 'Zombie industriel', 356],
    ['chained', 'Zombie enchaîné', 361],
    ['many-eyed', 'Zombie multi-œil', 366],
    ['carnivorous', 'Zombie carnivore', 371],
    ['hematic', 'Zombie hématique', 376],
    ['fragmented', 'Zombie fragmenté', 381],
    ['ancient', 'Zombie antique', 386],
    ['nebulous', 'Zombie nébuleux', 391],
  ]),
  ...family('exceptional', [
    ['ethereal', 'Zombie éthéré', 401],
    ['spectral', 'Zombie spectral', 405],
    ['dark', 'Zombie ténébreux', 408],
    ['mirror', 'Zombie miroir', 415],
    ['albino', 'Zombie albinos', 422],
    ['luminous', 'Zombie lumineux', 429],
    ['stormy', 'Zombie orageux', 436],
    ['blizzard', 'Zombie blizzard', 443],
    ['smoking', 'Zombie fumant', 450],
    ['runic', 'Zombie runique', 457],
    ['thorny-plus', 'Zombie épineux ++', 464],
    ['volatile', 'Zombie volatil', 471],
    ['chromatic', 'Zombie chromatique', 478],
    ['alpha', 'Zombie alpha', 490],
    ['abyssal', 'Zombie abyssal', 495],
  ]),
])

export const rosterEntry = (id: string) =>
  ZOMBIE_ROSTER.find((entry) => entry.id === id)
