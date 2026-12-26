// The HUD payload the game publishes and the UI reads.

export interface WeaponRarity {
  name: string
  color: string
}

/** A carried weapon. Melee weapons have no `magazine` nor `reserve`. */
export interface HudWeaponStat {
  label: string
  /** From 0 to 1. */
  value: number
}

export interface HudWeapon {
  name: string
  type: string
  model: string
  /** Characteristics, each against the best of the arsenal. */
  stats?: readonly HudWeaponStat[]
  rarity: WeaponRarity
  magazine?: number
  reserve?: number
}

export interface MapPosition {
  x: number
  z: number
}

export interface HudLauncher extends MapPosition {
  phase: 'ready' | 'liftoff' | 'flight' | 'rearming'
  rearmSeconds: number
  inRange: boolean
}

export interface HudWeapons {
  activeSlot: number
  /** `null` for an empty slot. */
  items: readonly (HudWeapon | null)[]
}

export interface MapRect {
  x: number
  y: number
  width: number
  height: number
}

/** Surroundings of the player in a 128 x 128 map space, north up. */
export interface HudSurroundings {
  walls: MapRect[]
  roads: MapRect[]
}

export interface HudMod {
  id: string
  name: string
  desc: string
  col: string
}

/** The mega boss being fought. */
export interface HudBoss {
  /** Slug, picks the look of its bar. */
  kind: string
  name: string
  health: number
  maxHealth: number
  /** From 1 to `stages`. */
  stage: number
  stages: number
  /** Immune while it changes stage. */
  guarded: boolean
}

/** A wave that has just started. */
export interface HudAnnouncement {
  wave: number
  total: number
  /** Mega boss or new tier of this wave, `null` on the others. */
  headline: string | null
}

/** Progress of a run with waves. */
export interface HudProgress {
  wave: number
  waveCount: number
  score: number
  kills: number
  /** Enemies of the wave not yet dead. */
  remaining: number
  difficulty: string
  seed: string
  victory: boolean
  mods: readonly HudMod[]
  /** Mods to choose from between two waves. */
  offer: readonly HudMod[]
  /** Short message about what just happened, `null` without one. */
  notice: string | null
  announcement: HudAnnouncement | null
  boss: HudBoss | null
  /** Seconds before the next wave, `null` while one is being fought. */
  breakSeconds: number | null
  chests: { x: number; y: number; content: 'weapon' | 'supply' }[]
  enemies: { x: number; y: number; type: string }[]
}

/** Payload of the `CORE_EVENTS.HUD_UPDATED` event. */
export interface DropHud {
  mode: 'solo' | 'online'
  stage: string
  opening: boolean
  light: 'red' | 'orange' | 'green'
  countdown: number
  prompt: 'stand' | 'jump' | null
  /** Briefing line of the aerial shot. */
  line: string | null
  flare: boolean
  jumpOrder: boolean
  fade: number
  skip: { votes: number; players: number } | null
}

export interface HudOffer {
  id: string
  name: string
  detail: string
  price: number
  image: string
  /** Why it cannot be bought, whatever the balance. */
  sold: string | null
}

export interface HudRarity {
  name: string
  color: string
}

export interface HudTune {
  stat: 'damage' | 'accuracy' | 'magazine' | 'rate' | 'reload'
  name: string
  level: number
  levels: number
  price: number
  /** The characteristic now and one level up. */
  now: string
  next: string
}

/** What is asked of the station the player stands at. */
export type StationOrder =
  | { type: 'ammo' | 'medkit' | 'grenade' }
  | { type: 'tune'; slot: number; stat: HudTune['stat'] }
  | { type: 'rarity'; slot: number }
  | { type: 'weapon'; index: number; drop?: boolean }
  | { type: 'reroll' }

export type HudStation =
  | {
      kind: 'supply' | 'armory'
      offers: HudOffer[]
      /** Teammates can be bought weapons, thrown on the ground. */
      canThrow?: boolean
      /** What another choice of weapons costs, at the armoury only. */
      reroll?: number
    }
  | {
      kind: 'workbench'
      weapons: {
        slot: number
        name: string
        image: string
        level: number
        rarity: HudRarity
        /** The next rarity and its price, `null` on the last one. */
        upgrade: { to: HudRarity; price: number } | null
      }[]
      /** Tunes of each carried weapon, by slot. */
      tunes: Record<number, HudTune[]>
    }

export interface HudUpdate {
  /** Scope to lay over the screen down the sights, `null` otherwise. */
  scope?: 'sniper' | 'svd' | 'crossbow' | null
  drop?: DropHud | null
  nightVision?: boolean
  position: MapPosition
  heading: number
  health: { current: number; max: number }
  /** Shield points, drawn joined to the health bar. */
  guard: number
  /** Counts the hits taken in the run, so that each one can flash. */
  hurt: number
  dead: boolean
  weapons: HudWeapons
  mapLimit: number
  launcher: HudLauncher | null
  /** Name of the weapon that can be picked up, `null` without one. */
  pickup: string | null
  /** Remaining dash cooldown in seconds. */
  dashCooldown: number
  fps: number
  minimap: HudSurroundings
  /** `null` while no wave was started. */
  run: HudProgress | null
  /** Second winds left and, for one who fell, what happens next. */
  life: {
    winds: number
    /** Seconds before getting back up, `null` for one standing or out. */
    reviveIn: number | null
    out: boolean
    /** Following another player. */
    watching: boolean
  }
  /** ROY: the balance of the casino, or the fictive one. `null` while unknown. */
  credits: number | null
  /** Vending machine within reach. */
  machine: { kind: 'ammo' | 'shield'; used: boolean } | null
  /** Grenades and medkits carried, `null` outside the kingdom. */
  supplies: { grenade: number; medkit: number } | null
  /** The station within reach, and what it sells. */
  station: HudStation | null
  /** Orders of the weapon machine within reach. */
  order: {
    /** Empty outside the wave before a mega boss. */
    offers: {
      label: string
      /** Picture of what is delivered. */
      image: string
      detail: string
      price: number
      taken: boolean
    }[]
    left: number
    /** Wave during which orders open next. */
    opensAt: number
  } | null
  /** Upgrade machine within reach. */
  upgrade: {
    /** Carried weapons, empty outside the wave before a mega boss. */
    weapons: {
      slot: number
      label: string
      image: string
      detail: string
      /** `null` at the last rarity. */
      price: number | null
    }[]
    left: number
    opensAt: number
  } | null
  /** A delivered crate is within reach. */
  crateInReach: boolean
  /** Both gun slots are taken: picking up leaves a weapon behind. */
  swaps: boolean
  /** A chest is within reach. */
  chestInReach: boolean
}
