// The HUD payload the game publishes and the UI reads.

export interface WeaponRarity {
  name: string
  color: string
}

/** A carried weapon. Melee weapons have no `magazine` nor `reserve`. */
export interface HudWeapon {
  name: string
  type: string
  model: string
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

/** Payload of the `CORE_EVENTS.HUD_UPDATED` event. */
export interface HudUpdate {
  position: MapPosition
  heading: number
  health: { current: number; max: number }
  dead: boolean
  weapons: HudWeapons
  mapLimit: number
  launcher: HudLauncher | null
  /** Name of the weapon that can be picked up, `null` without one. */
  pickup: string | null
  /** Remaining dash cooldown in seconds. */
  dashCooldown: number
  minimap: HudSurroundings
}
