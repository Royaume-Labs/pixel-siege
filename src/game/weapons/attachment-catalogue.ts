/*
 * The catalogue of the attachments: the eleven mounts of the owner's list
 * and the part of a weapon each one replaces; what each attachment is, the
 * kinds of weapon it is made for, what it changes on the weapon (the game's
 * numbers, shared with the server, which alone decides what a player owns
 * and mounts) and what opens it. Which weapons hold each is the delivery's,
 * per weapon, in `attachment-styles.ts`.
 */
import { ARSENAL } from "@/game/data/arsenal"
import { isInPlay } from "@/game/data/kingdom-arms"
import type { TuneStat } from "@/game/data/stations"
import { deepFreeze } from "@/shared/utils/deep-freeze"
/** The mounts of a weapon, in the order the owner lists their categories, which the casier keeps. */
export const ATTACHMENT_MOUNTS = ["sight", "muzzle", "barrel", "underbarrel", "magazine", "rear-grip", "stock", "side", "fire", "comb", "buttplate"] as const

export type AttachmentMount = (typeof ATTACHMENT_MOUNTS)[number]

/** What the casier calls a mount: the owner's categories, the laser for its two devices. */
export const MOUNT_LABELS: Readonly<Record<AttachmentMount, string>> = deepFreeze({
  sight: "OPTIQUE",
  muzzle: "BOUCHE",
  barrel: "CANON",
  underbarrel: "SOUS-CANON",
  magazine: "CHARGEUR",
  "rear-grip": "POIGNÉE ARRIÈRE",
  stock: "CROSSE",
  side: "LASER",
  fire: "MODS DE TIR",
  comb: "PEIGNE",
  buttplate: "TALON DE CROSSE",
})

/**
 * The part of a weapon the attachments of a mount replace, as the Blockbench
 * agent takes it out of the model; `null` where they only add. A part bears
 * that name in `parts.json`.
 */
export const MOUNT_PARTS: Readonly<Record<AttachmentMount, string | null>> = deepFreeze({
  sight: "sights",
  muzzle: "muzzle",
  barrel: "barrel",
  underbarrel: null,
  magazine: "magazine",
  "rear-grip": "grip",
  stock: "stock",
  side: null,
  fire: "trigger",
  comb: "comb",
  buttplate: "buttplate",
})

/** The bone of a weapon a mount follows: the magazine moves with a reload; the others stay on the weapon. */
export const BONE_OF: Readonly<Record<AttachmentMount, "weapon" | "mag">> = deepFreeze({
  sight: "weapon",
  muzzle: "weapon",
  barrel: "weapon",
  underbarrel: "weapon",
  magazine: "mag",
  "rear-grip": "weapon",
  stock: "weapon",
  side: "weapon",
  fire: "weapon",
  comb: "weapon",
  buttplate: "weapon",
})

/** What a weapon is for the attachments made for its kind: the weapon it fires as (`arsenal.ts`), the long guns apart. */
export type WeaponFamily = "handgun" | "smg" | "rifle" | "shotgun" | "sniper" | "machine-gun" | "launcher" | "melee" | "special"

const FAMILY_OF_BASE: Readonly<Record<string, WeaponFamily>> = {
  pistol: "handgun",
  smg: "smg",
  shotgun: "shotgun",
  rifle: "rifle",
  sniper: "sniper",
  minigun: "machine-gun",
  rocket: "launcher",
  axe: "melee",
  railgun: "special",
  tesla: "special",
}

/** The family of a weapon in play, by the weapon it fires as; `undefined` for any other id. */
export const familyOf = (weapon: string): WeaponFamily | undefined =>
  isInPlay(weapon) ? FAMILY_OF_BASE[ARSENAL.find(({ id }) => id === weapon)?.base ?? weapon] : undefined

const LONG_GUNS: readonly WeaponFamily[] = ["smg", "rifle", "shotgun", "sniper", "machine-gun"]
const FIREARMS: readonly WeaponFamily[] = ["handgun", ...LONG_GUNS]
const STEADY: readonly WeaponFamily[] = ["rifle", "sniper", "shotgun", "machine-gun"]
const AUTOMATIC: readonly WeaponFamily[] = ["smg", "rifle", "machine-gun"]
const TAPPED: readonly WeaponFamily[] = ["handgun", "shotgun", "sniper"]

export type AttachmentId =
  | "red-dot-sight"
  | "scope-x2"
  | "scope-x4"
  | "suppressor"
  | "muzzle-brake"
  | "compensator"
  | "short-barrel"
  | "long-barrel"
  | "heavy-barrel"
  | "vertical-grip"
  | "handguard"
  | "extended-magazine"
  | "drum-magazine"
  | "ergonomic-grip"
  | "weighted-grip"
  | "folding-stock"
  | "heavy-stock"
  | "laser"
  | "tactical-light"
  | "burst-selector"
  | "trigger-job"
  | "match-trigger"
  | "cheek-rest"
  | "raised-comb"
  | "recoil-pad"
  | "heavy-buttplate"

/**
 * What a fire mod changes on the trigger and the recoil of a weapon: what
 * the workbench sells nowhere, so that no tune is touched.
 */
export interface FireMod {
  /** The trigger the weapon fires with while the mod is mounted, in place of its own. */
  trigger?:
    | {
        type: "burst"
        count: number
        reset: number
      }
    | { type: "automatic" }
  /** Share of the recoil taken off, or added, on every shot. */
  recoil?: number
  /** The trigger of a match: a shot `after` seconds or more since the last recoils by `rested`, a shot within by `chained`. */
  match?: {
    after: number
    rested: number
    chained: number
  }
}

export interface AttachmentDefinition {
  id: AttachmentId
  /** Display name (French). */
  name: string
  mount: AttachmentMount
  /** One sentence on what it is. */
  line: string
  /** The kinds of weapon it is made for; a weapon's delivery says which it holds among them. */
  fits: readonly WeaponFamily[]
  /**
   * What it changes on the weapon, in levels of the workbench: above 0 a
   * gain, under it a loss. What a level opens trades a level for a level;
   * what ROY buys gains one. A fire mod has none: it changes the fire alone.
   */
  effects: Readonly<Partial<Record<TuneStat, number>>>
  /** The trigger and the recoil it changes, for a fire mod. */
  fire?: FireMod
  /**
   * How it sounds on the weapon it is mounted on, as shares of what the
   * weapon's own sounds are; `{}` leaves them whole. Derived in
   * `attachment-sounds.ts` until the owner's recordings come.
   */
  sound: SoundProfile
  /** What opens it: the level of the player, or the ROY it costs, once for every weapon it is made for. */
  unlock: { level: number } | { price: number }
}

/** What an attachment changes of the sounds of its weapon: the shot it goes through, the reload it stretches; shares of what the weapon's own sounds are. */
export interface SoundProfile {
  /** The shot: the filter it goes through, a share of its pitch, of its gain and of its length. */
  shot?: {
    filter?: "lowpass" | "highpass"
    cutoff?: number
    rate?: number
    gain?: number
    decay?: number
  }
  /** The reload: a share of its pitch and of its length, of its gain, and clicks added at shares of its length, a drum seating itself. */
  reload?: {
    rate?: number
    time?: number
    gain?: number
    clicks?: readonly number[]
  }
}

/** The twenty-six attachments, mount by mount in the owner's order. Which weapons hold each is the delivery's, per weapon. */
export const ATTACHMENTS: readonly AttachmentDefinition[] = deepFreeze([
  {
    id: "red-dot-sight",
    name: "Viseur point rouge",
    mount: "sight",
    line: "Un point rouge vif pour viser juste, en tirant plus posément.",
    fits: FIREARMS,
    effects: { accuracy: 1, rate: -1 },
    sound: {},
    unlock: { level: 9 },
  },
  {
    id: "scope-x2",
    name: "Lunette ×2",
    mount: "sight",
    line: "Deux fois plus près de la cible : un tir serré, une cadence posée.",
    fits: LONG_GUNS,
    effects: { accuracy: 2, rate: -1 },
    sound: {},
    unlock: { price: 900 },
  },
  {
    id: "scope-x4",
    name: "Lunette ×4",
    mount: "sight",
    line: "Quatre fois plus près : le tir le plus serré, au prix de la cadence.",
    fits: ["rifle", "sniper", "machine-gun"],
    effects: { accuracy: 3, rate: -2 },
    sound: {},
    unlock: { price: 1800 },
  },
  {
    id: "suppressor",
    name: "Silencieux",
    mount: "muzzle",
    line: "Étouffe le tir et garde la balle sur sa ligne, au prix de sa force.",
    fits: FIREARMS,
    effects: { accuracy: 1, damage: -1 },
    sound: {
      shot: { filter: "lowpass", cutoff: 1200, rate: 0.9, gain: 0.45, decay: 0.85 },
    },
    unlock: { level: 8 },
  },
  {
    id: "muzzle-brake",
    name: "Frein de bouche",
    mount: "muzzle",
    line: "Renvoie les gaz pour enchaîner plus vite, en ouvrant le tir.",
    fits: STEADY,
    effects: { rate: 1, accuracy: -1 },
    sound: {
      shot: { filter: "highpass", cutoff: 900, rate: 1.05, gain: 1.15 },
    },
    unlock: { level: 6 },
  },
  {
    id: "compensator",
    name: "Compensateur",
    mount: "muzzle",
    line: "Évacue les gaz vers le haut : le tir reste droit, l’arme plus longue à manier.",
    fits: FIREARMS,
    effects: { accuracy: 1, reload: -1 },
    sound: {
      shot: { filter: "highpass", cutoff: 1400, rate: 1.1, decay: 0.6 },
    },
    unlock: { level: 3 },
  },
  {
    id: "short-barrel",
    name: "Canon court",
    mount: "barrel",
    line: "Plus court, plus vif à faire pivoter : l’arme revient plus vite, le tir s’ouvre.",
    fits: LONG_GUNS,
    effects: { reload: 1, accuracy: -1 },
    sound: {
      shot: { rate: 1.1, gain: 0.95 },
    },
    unlock: { level: 5 },
  },
  {
    id: "long-barrel",
    name: "Canon long",
    mount: "barrel",
    line: "Un canon allongé qui serre le tir au loin, plus lourd à manœuvrer.",
    fits: LONG_GUNS,
    effects: { accuracy: 2, reload: -1 },
    sound: {
      shot: { rate: 0.92, gain: 1.05 },
    },
    unlock: { price: 1100 },
  },
  {
    id: "heavy-barrel",
    name: "Canon renforcé",
    mount: "barrel",
    line: "Un canon épais qui garde la force de ses balles, à une cadence posée.",
    fits: LONG_GUNS,
    effects: { damage: 1, rate: -1 },
    sound: {
      shot: { rate: 0.95, gain: 1.1 },
    },
    unlock: { level: 10 },
  },
  {
    id: "vertical-grip",
    name: "Poignée verticale",
    mount: "underbarrel",
    line: "Une poignée sous le canon qui calme le tir, et gêne un peu les mains.",
    fits: LONG_GUNS,
    effects: { accuracy: 1, reload: -1 },
    sound: {},
    unlock: { level: 12 },
  },
  {
    id: "handguard",
    name: "Garde-main",
    mount: "underbarrel",
    line: "Un fourreau qui garde le canon frais : les balles gardent leur force, l’arme s’encombre.",
    fits: LONG_GUNS,
    effects: { damage: 2, reload: -1 },
    sound: {},
    unlock: { price: 1200 },
  },
  {
    id: "extended-magazine",
    name: "Chargeur étendu",
    mount: "magazine",
    line: "Un chargeur plus long : plus de balles, un peu plus lent à remplacer.",
    fits: FIREARMS,
    effects: { magazine: 2, reload: -1 },
    sound: {
      reload: {
        rate: 0.9,
        time: 1.1,
        gain: 1.1,
        clicks: [0.42],
      },
    },
    unlock: { price: 600 },
  },
  {
    id: "drum-magazine",
    name: "Tambour",
    mount: "magazine",
    line: "Un disque de balles : le chargeur s’allonge beaucoup, le changement aussi.",
    fits: ["smg", "rifle", "shotgun", "machine-gun"],
    effects: { magazine: 3, reload: -2 },
    sound: {
      reload: {
        rate: 0.7,
        time: 1.3,
        gain: 1.25,
        clicks: [0.78],
      },
    },
    unlock: { price: 1500 },
  },
  {
    id: "ergonomic-grip",
    name: "Poignée ergonomique",
    mount: "rear-grip",
    line: "Une prise qui tombe sous la main : la cadence suit, le visé flotte.",
    fits: LONG_GUNS,
    effects: { rate: 1, accuracy: -1 },
    sound: {},
    unlock: { level: 7 },
  },
  {
    id: "weighted-grip",
    name: "Poignée lestée",
    mount: "rear-grip",
    line: "Du poids dans la paume qui calme le tir, au prix de la remontée.",
    fits: LONG_GUNS,
    effects: { accuracy: 1, reload: -1 },
    sound: {
      reload: { rate: 0.95, gain: 1.05 },
    },
    unlock: { level: 11 },
  },
  {
    id: "folding-stock",
    name: "Crosse pliante",
    mount: "stock",
    line: "Se replie pour manier l’arme plus vite, au prix d’un appui moins ferme.",
    fits: ["smg", "rifle", "shotgun", "machine-gun"],
    effects: { reload: 1, accuracy: -1 },
    sound: {},
    unlock: { level: 16 },
  },
  {
    id: "heavy-stock",
    name: "Crosse lourde",
    mount: "stock",
    line: "Du bois massif qui cale l’épaule : le tir se resserre, l’arme plus lourde à manier.",
    fits: STEADY,
    effects: { accuracy: 2, reload: -1 },
    sound: {},
    unlock: { price: 1000 },
  },
  {
    id: "laser",
    name: "Laser",
    mount: "side",
    line: "Un point rouge sur la cible : la mise en joue va plus vite, le tir perd en force.",
    fits: FIREARMS,
    effects: { rate: 1, damage: -1 },
    sound: {},
    unlock: { level: 2 },
  },
  {
    id: "tactical-light",
    name: "Lampe tactique",
    mount: "side",
    line: "Éclaire le puits du chargeur : le changement va plus vite, une rangée de balles s’en va.",
    fits: FIREARMS,
    effects: { reload: 1, magazine: -1 },
    sound: {},
    unlock: { level: 4 },
  },
  {
    id: "burst-selector",
    name: "Sélecteur de rafale",
    mount: "fire",
    line: "Trois coups par pression, bien tenus : le recul faiblit, le feu s’interrompt entre les rafales.",
    fits: AUTOMATIC,
    effects: {},
    fire: {
      trigger: { type: "burst", count: 3, reset: 0.3 },
      recoil: -0.25,
    },
    sound: {},
    unlock: { level: 15 },
  },
  {
    id: "trigger-job",
    name: "Travail de détente",
    mount: "fire",
    line: "Une détente polie qui laisse partir les coups tant qu’on la tient : l’arme boutte davantage.",
    fits: TAPPED,
    effects: {},
    fire: {
      trigger: { type: "automatic" },
      recoil: 0.25,
    },
    sound: {},
    unlock: { level: 13 },
  },
  {
    id: "match-trigger",
    name: "Détente de match",
    mount: "fire",
    line: "Le tir posé part sans un sursaut ; les coups à la chaîne reculent davantage.",
    fits: FIREARMS,
    effects: {},
    fire: {
      match: { after: 1, rested: -0.5, chained: 0.15 },
    },
    sound: {},
    unlock: { price: 800 },
  },
  {
    id: "cheek-rest",
    name: "Appui-joue",
    mount: "comb",
    line: "La joue trouve sa place à chaque épaule : le visé tombe juste, l’arme met plus longtemps à revenir.",
    fits: ["rifle", "sniper"],
    effects: { accuracy: 1, reload: -1 },
    sound: {},
    unlock: { level: 9 },
  },
  {
    id: "raised-comb",
    name: "Peigne rehaussé",
    mount: "comb",
    line: "Une joue haute pour viser à travers la lunette : le tir se resserre, la cadence se pose.",
    fits: ["rifle", "sniper"],
    effects: { accuracy: 2, rate: -1 },
    sound: {},
    unlock: { price: 1200 },
  },
  {
    id: "recoil-pad",
    name: "Talon amortisseur",
    mount: "buttplate",
    line: "Une plaque souple qui boit le choc : le tir reste droit, l’arme plus longue à épauler.",
    fits: STEADY,
    effects: { accuracy: 1, reload: -1 },
    sound: {},
    unlock: { level: 8 },
  },
  {
    id: "heavy-buttplate",
    name: "Talon lesté",
    mount: "buttplate",
    line: "Une plaque d’acier qui cale l’épaule : le tir se resserre, l’arme moins vive.",
    fits: STEADY,
    effects: { accuracy: 2, reload: -1 },
    sound: {},
    unlock: { price: 1400 },
  },
])

const BY_ID: ReadonlyMap<string, AttachmentDefinition> = new Map(ATTACHMENTS.map((attachment) => [attachment.id, attachment]))

/** The attachment an id names, `undefined` for any other name. */
export const attachmentOf = (id: string | undefined): AttachmentDefinition | undefined => (id && BY_ID.has(id) ? BY_ID.get(id) : undefined)

/** Whether an attachment is made for the kind of a weapon in play. */
export const fitsWeapon = (attachment: AttachmentDefinition, weapon: string): boolean => {
  const family = familyOf(weapon)
  return family !== undefined && attachment.fits.includes(family)
}
/** What a level opens, in the order of the catalogue. */
export const attachmentsAt = (level: number): readonly AttachmentDefinition[] => ATTACHMENTS.filter(({ unlock }) => "level" in unlock && unlock.level <= level)
