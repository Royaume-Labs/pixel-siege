// The HUD payload the game publishes and the UI reads.
import type { Zone } from "@/shared/types/telemetry"

export interface WeaponRarity {
  name: string
  color: string
}

/** A characteristic a level of workbench can be bought on. */
export type TuneStat = "damage" | "accuracy" | "magazine" | "rate" | "reload" | "crit" | "pierce"

/**
 * A carried weapon: what it is, what it wears and what was bought on it.
 * Melee weapons have no `magazine` nor `reserve`.
 */
export interface HudWeapon {
  id: string
  name: string
  type: string
  model: string
  rarity: WeaponRarity
  magazine?: number
  reserve?: number
  /** The skin worn on it. */
  skin: string
  /** Levels bought at the workbench, by characteristic. */
  tunes: Readonly<Partial<Record<TuneStat, number>>>
  /** What is mounted on it, by mount; nothing when absent. */
  attachments?: Readonly<Record<string, string>>
  /** Levels its rarity opens on each characteristic. */
  tuneLevels: number
}

export interface MapPosition {
  x: number
  z: number
}

export interface HudWeapons {
  activeSlot: number
  /** `null` for an empty slot. */
  items: readonly (HudWeapon | null)[]
}

/** A player of the session, for the list shown under its key. */
export interface HudPlayer {
  /** Their seat in the session. */
  seat: number
  /** Their name as the sign-in knows them; `null` for one who is not signed in. */
  name: string | null
  health: {
    current: number
    max: number
  }
  /** Standing, down and waiting for a revive, or out of the run. */
  state: "up" | "down" | "out"
}

export interface MapRect {
  x: number
  y: number
  width: number
  height: number
}

/** What the mini-carte marks, and where it stands from the player, in metres: east and south positive, as the world counts them. */
export interface HudBlip {
  x: number
  z: number
  kind: "player" | "enemy" | "objective" | "station" | "boss"
}

/** The mini-carte: what half its width shows from the player, in metres, and what it marks. */
export interface HudMinimap {
  range: number
  blips: readonly HudBlip[]
}

/** A place of the whole map, in its own space. */
export interface HudMapPoint {
  x: number
  y: number
}

/** The whole map, in a 256 x 256 space, north up: shown when the player opens it. */
export interface HudWholeMap {
  walls: MapRect[]
  player: HudMapPoint & { heading: number }
  /** The other players of the session. */
  players: HudMapPoint[]
  enemies: (HudMapPoint & { type: string })[]
  chests: (HudMapPoint & { content: "weapon" | "supply" })[]
}

export interface HudMod {
  id: string
  name: string
  desc: string
  col: string
  /** Rarity of the mod and its colour. */
  rarity?: {
    name: string
    color: string
  }
  /** Level reached (owned) or reached by taking it (on offer), and the last one. */
  level?: number
  levels?: number
}

/** The vote of the squad between two waves. */
export interface HudVote {
  /** Votes of each offered mod, in the order of the offer. */
  tally: readonly number[]
  /** The mod the local player voted for, `null` while they have not. */
  voted: string | null
  /** Votes cast and players whose vote is waited for. */
  voters: number
  players: number
  /** Seconds left before the most voted mod wins alone. */
  seconds: number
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
  /** Zombies the whole squad killed. */
  kills: number
  /** Zombies the local player killed. */
  ownKills: number
  /** Enemies of the wave not yet dead. */
  remaining: number
  difficulty: string
  seed: string
  victory: boolean
  mods: readonly HudMod[]
  /** Mods to choose from between two waves. */
  offer: readonly HudMod[]
  /** The vote under way, `null` outside a session. */
  vote?: HudVote | null
  /** Short message about what just happened, `null` without one. */
  notice: string | null
  announcement: HudAnnouncement | null
  boss: HudBoss | null
  /** Seconds before the next wave, `null` while one is being fought. */
  breakSeconds: number | null
  chests: {
    x: number
    y: number
    content: "weapon" | "supply"
  }[]
  enemies: {
    x: number
    y: number
    type: string
  }[]
}

/** Payload of the `CORE_EVENTS.HUD_UPDATED` event. */
export interface DropHud {
  mode: "solo" | "online"
  stage: string
  opening: boolean
  light: "red" | "orange" | "green"
  countdown: number
  prompt: "stand" | "jump" | null
  /** Briefing line of the aerial shot. */
  line: string | null
  flare: boolean
  jumpOrder: boolean
  fade: number
  skip: {
    votes: number
    players: number
  } | null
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
  stat: TuneStat
  name: string
  level: number
  /** Levels the rarity of this weapon opens: the last is closed until it is forged. */
  levels: number
  /** Why nothing more can be bought, `null` while a level can. */
  locked: string | null
  price: number
  /** The characteristic now and one level up. */
  now: string
  next: string
}

/** What is asked of the station the player stands at. */
export type StationOrder = { type: "ammo" | "medkit" | "grenade" } | {
  type: "tune"
  slot: number
  stat: HudTune["stat"]
} | {
  type: "rarity"
  slot: number
} | {
  type: "weapon"
  index: number
  drop?: boolean
} | { type: "reroll" } | {
  /** Give back a weapon bought during this break, and get its ROY back. */
  type: "sell"
  slot: number
}

export type HudStation = {
  kind: "supply" | "armory"
  offers: HudOffer[]
  /** Teammates can be bought weapons, thrown on the ground. */
  canThrow?: boolean
  /** What another choice of weapons costs, at the armoury only. */
  reroll?: number
  /** Weapons bought this break that the armoury takes back, at the armoury only. */
  resale?: {
    slot: number
    name: string
    price: number
  }[]
} | {
  kind: "workbench"
  weapons: {
    slot: number
    name: string
    image: string
    level: number
    rarity: HudRarity
    /** The next rarity and its price, `null` on the last one. */
    upgrade: {
      to: HudRarity
      price: number
    } | null
  }[]
  /** Tunes of each carried weapon, by slot. */
  tunes: Record<number, HudTune[]>
} | {
  /** The beacon calls the next wave: it sells nothing. */
  kind: "beacon"
  /** The wave its call starts. */
  next: number
}

export interface HudUpdate {
  /** Scope to lay over the screen down the sights, `null` otherwise. */
  scope?: "sniper" | "svd" | "crossbow" | null
  drop?: DropHud | null
  nightVision?: boolean
  position: MapPosition
  /** The place of the map the player stands in. */
  zone: Zone
  heading: number
  health: {
    current: number
    max: number
  }
  /** Shield points, drawn joined to the health bar. */
  guard: number
  /** Endurance, drawn as a thin bar under the health. */
  stamina: {
    current: number
    max: number
  }
  /** Counts the hits taken in the run, so that each one can flash. */
  hurt: number
  dead: boolean
  weapons: HudWeapons
  /** The players of the session, the local one first, then the others as they arrived; `null` outside a run. */
  players: HudPlayer[] | null
  /** The key of the list of the players is held, in a run. */
  playersShown: boolean
  mapLimit: number
  /** Name of the weapon that can be picked up, `null` without one. */
  pickup: string | null
  /** Remaining dash cooldown in seconds. */
  dashCooldown: number
  fps: number
  minimap: HudMinimap
  /** The whole map, only while the player opened it. */
  wholeMap?: HudWholeMap | null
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
    /** A second chance on offer while the player is down, `null` otherwise. */
    offer: {
      seconds: number
      price: number
      paying: boolean
    } | null
  }
  /** ROY: the balance of the casino. `null` while unknown or unavailable. */
  credits: number | null
  /** Grenades and medkits carried, `null` outside the kingdom. */
  supplies: {
    grenade: number
    medkit: number
  } | null
  /** The station within reach, and what it sells. */
  station: HudStation | null
  /** Both gun slots are taken: picking up leaves a weapon behind. */
  swaps: boolean
  /** A chest is within reach. */
  chestInReach: boolean
  /** A door or the lever of a gate is within reach of the action key; `null` by none. */
  fixture: {
    kind: "door" | "gate"
    /** Whether it stands open now. */
    open: boolean
  } | null
  /** The lever of the shooting range is within reach of the action key: whether its targets stand, and the points of the player there; `null` by none. */
  range: {
    raised: boolean
    score: number
  } | null
  /**
   * The first wave waits at the gate of the kingdom and the local player
   * stands outside it: with the seconds before they are set inside, `null`
   * while nobody inside waits for them. Absent otherwise.
   */
  gate?: { seconds: number | null } | null
}
