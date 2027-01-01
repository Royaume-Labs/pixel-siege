/*
 * The mods offered between two waves. What a level of each gives is here,
 * once: the effects read `MOD_EFFECTS` where they act, and the French line of
 * a mod is made of the same numbers, never a second copy of them.
 */
import { deepFreeze } from "@/shared/utils/deep-freeze"

export type ModRarity = "common" | "rare" | "epic" | "legendary"

/**
 * What a level of each mod gives. Most mods grow by a law of their level
 * (`weapons/weapon-modifiers.ts` and the systems that apply them); the numbers
 * here are what the first level gives, or the bound it never crosses.
 */
export const MOD_EFFECTS = deepFreeze({
  /** The share of the reload time a level takes off, and the most it may take altogether. */
  fastreload: { share: 0.35, most: 0.85 },
  /** The cadence of fire, as a multiple, once a level. */
  rapidfire: { rate: 1.18 },
  /** The share of the magazine and of the reserve a level adds. */
  bigmag: { share: 0.4 },
  /** The ammunition of the crates and the chests, as a multiple at the first level. */
  scavenger: { ammo: 1.5 },
  /** The care of the kits and the apples, as a multiple at the first level. */
  siphon: { heal: 1.5 },
  /** The share of the kick a level takes off, and the most it may take altogether. */
  steady: { share: 0.25, most: 0.8 },
  /** The damage, as a multiple, and the spread, once a level. */
  hawk: { damage: 1.15, spread: 0.7 },
  /** The recharge of the shield, as a multiple, once a level. */
  shieldplus: { recharge: 0.7 },
  /** The recharge of the boost, divided by `faster` once a level, and never under `least` seconds. */
  dashplus: { faster: 2, least: 1.4 },
  /** Health a level gives back by elimination. */
  vampire: { heal: 8 },
  /** Health a level gives back a second. */
  regen: { perSecond: 1 },
  /** Seconds of immunity a level past the first adds to every second wind. */
  laststand: { immunity: 2 },
  /** The damage taken, as a multiple, once a level. */
  hardened: { damage: 0.75 },
  /** Zombies a level more a bullet goes through. */
  piercing: { through: 1 },
  /** The blast of a bullet around what it touches, in metres at the first level; the share of its damage the blast deals, and the most that share reaches. */
  explosive: { radius: 2.4, damage: 0.45, most: 0.9 },
  /** The damage and the cadence, as multiples, once a level. */
  overdrive: { damage: 1.1, rate: 1.1 },
})

export type ModId = keyof typeof MOD_EFFECTS

/** A share as the player reads it: a third is `33%`. */
const pct = (share: number) => `${Math.round(share * 100)}%`

/** A small count as a sentence says it. */
const inWords = (count: number) => ["zéro", "une", "deux", "trois", "quatre", "cinq"][count] ?? String(count)

/** The line of each mod, from the numbers of its first level. */
const WORDINGS: Readonly<{ [Id in ModId]: (effect: (typeof MOD_EFFECTS)[Id]) => string }> = {
  fastreload: ({ share }) => `Rechargement ${pct(share)} plus rapide sur toutes les armes`,
  rapidfire: ({ rate }) => `Cadence de tir +${pct(rate - 1)}`,
  bigmag: ({ share }) => `+${pct(share)} de munitions max et chargeurs remplis`,
  scavenger: ({ ammo }) => `+${pct(ammo - 1)} de munitions dans les caisses et les coffres`,
  siphon: ({ heal }) => `+${pct(heal - 1)} de soins sur les trousses et les pommes`,
  steady: ({ share }) => `Recul des armes -${pct(share)}`,
  hawk: ({ damage }) => `+${pct(damage - 1)} de dégâts et dispersion réduite`,
  shieldplus: ({ recharge }) => `Bouclier : -${pct(1 - recharge)} de recharge`,
  dashplus: ({ faster }) => `Boost : recharge ${inWords(faster)} fois plus vite`,
  vampire: ({ heal }) => `+${heal} PV par élimination`,
  regen: ({ perSecond }) => `Rend ${perSecond} PV par seconde`,
  laststand: ({ immunity }) => `${immunity} s d’immunité en plus à chaque second souffle`,
  hardened: ({ damage }) => `-${pct(1 - damage)} de dégâts subis`,
  piercing: ({ through }) => `Les balles traversent ${through === 1 ? "un zombie" : `${through} zombies`} de plus`,
  explosive: () => "Chaque balle explose autour de ce qu’elle touche",
  overdrive: ({ damage, rate }) => `+${pct(damage - 1)} de dégâts et +${pct(rate - 1)} de cadence sur toutes les armes`,
}

export interface ModDefinition {
  /** Stable identifier. */
  id: ModId
  /** Display name (French). */
  name: string
  /** Display description (French), that of the first level, made of `MOD_EFFECTS`. */
  desc: string
  /** CSS colour used by the mod picker. */
  col: string
  rarity: ModRarity
  /** Levels the mod reaches: each one taken again makes it stronger. */
  levels: number
}

/**
 * How often a rarity comes up between two waves: its weight at the first
 * wave and at the last one, the waves between lining them up.
 */
export const MOD_RARITIES: Readonly<
  Record<
    ModRarity,
    {
      name: string
      css: string
      weight: [number, number]
      levels: number
    }
  >
> = deepFreeze({
  common: {
    name: "COMMUN",
    css: "#cfc7e6",
    weight: [62, 28],
    levels: 3,
  },
  rare: {
    name: "RARE",
    css: "#5aa9ff",
    weight: [30, 40],
    levels: 4,
  },
  epic: {
    name: "ÉPIQUE",
    css: "#c07dff",
    weight: [7, 24],
    levels: 5,
  },
  legendary: {
    name: "LÉGENDAIRE",
    css: "#ffb347",
    weight: [1, 12],
    levels: 5,
  },
})

/** A mod already owned weighs this times more: improving it is a real choice. */
export const MOD_UPGRADE_WEIGHT = 1.6

/** One mod of the catalogue, its line made of what its first level gives. */
const mod = <Id extends ModId>(id: Id, { name, col, rarity, levels }: Omit<ModDefinition, "id" | "desc">): ModDefinition => ({
  id,
  name,
  desc: WORDINGS[id](MOD_EFFECTS[id]),
  col,
  rarity,
  levels,
})

/** The mods, in the order the levels open them by rarity. */
export const MODS: readonly ModDefinition[] = deepFreeze([
  mod("fastreload", { name: "RECHARGE ÉCLAIR", col: "#8fe4ff", rarity: "common", levels: 3 }),
  mod("rapidfire", { name: "GÂCHETTE LÉGÈRE", col: "#ffe066", rarity: "common", levels: 3 }),
  mod("bigmag", { name: "CHARGEURS XL", col: "#ffd447", rarity: "common", levels: 3 }),
  mod("scavenger", { name: "RÉCUPÉRATEUR", col: "#b48cff", rarity: "common", levels: 3 }),
  mod("siphon", { name: "SIPHON", col: "#5bf08a", rarity: "common", levels: 3 }),
  mod("steady", { name: "PIED FERME", col: "#9aa3b8", rarity: "common", levels: 3 }),
  mod("hawk", { name: "ŒIL DE FAUCON", col: "#5bf08a", rarity: "rare", levels: 4 }),
  mod("shieldplus", { name: "NOYAU DE BOUCLIER", col: "#7df9ff", rarity: "rare", levels: 4 }),
  mod("dashplus", { name: "PROPULSEUR", col: "#ff8a5a", rarity: "rare", levels: 4 }),
  mod("vampire", { name: "VAMPIRISME", col: "#ff5fa2", rarity: "rare", levels: 4 }),
  mod("regen", { name: "RÉGÉNÉRATION", col: "#5bf08a", rarity: "rare", levels: 5 }),
  mod("laststand", { name: "DERNIER SOUFFLE", col: "#ff5fa2", rarity: "rare", levels: 3 }),
  mod("hardened", { name: "ARMURE RÉACTIVE", col: "#9aa3b8", rarity: "epic", levels: 5 }),
  mod("piercing", { name: "BALLES PERÇANTES", col: "#8fe4ff", rarity: "epic", levels: 3 }),
  mod("explosive", { name: "BALLES EXPLOSIVES", col: "#ffb347", rarity: "legendary", levels: 5 }),
  mod("overdrive", { name: "SURCHARGE", col: "#ffb347", rarity: "legendary", levels: 5 }),
])

const BY_ID: ReadonlyMap<string, ModDefinition> = new Map(MODS.map((definition) => [definition.id, definition]))

export const modOf = (id: string) => BY_ID.get(id)

/** Weight of a rarity between two waves, following the wave. */
export const modRarityWeight = (rarity: ModRarity, wave: number): number => {
  const [first, last] = MOD_RARITIES[rarity].weight
  const reach = Math.min(1, Math.max(0, (wave - 1) / 199))

  return first + (last - first) * reach
}
