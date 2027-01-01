/*
 * A run at one moment: all a resumed game puts back as it was left, the
 * player, the wave, the world and the draws still to come. It travels inside a
 * saved game, sent by the browser, so it is checked on arrival.
 */
import { isAmount, isBoolean, isCount, isList, isNumber, isOneOf, isRecord, isShape, isText, nullable, type Check } from "@/shared/utils/shape"

export interface SavedWeapon {
  id: string
  rarity: number
  /** `null` stands for "unlimited": JSON has no infinity. */
  mag: number | null
  ammo: number | null
  /** Levels bought at the workbench. */
  tunes?: Record<string, number>
  /** What is mounted on it, by mount; a weapon saved before any gives none. */
  attachments?: Record<string, string>
  /** What the weapon went through, as the weapon carries it. */
  tags?: Record<string, number | string>
  /** The magazine and the reserve as the mods of its carrier made them; absent, the mods alone give them. */
  magSize?: number | null
  ammoMax?: number | null
}

/** A weapon lying on the ground. */
export interface SavedGroundWeapon extends SavedWeapon {
  x: number
  y: number
  z: number
}

export interface SavedPlayer {
  x: number
  y: number
  z: number
  yaw: number
  pitch: number
  hp: number
  maxHp: number
  alive: boolean
  /** Down, with a second chance still to be decided of. */
  pending: boolean
  winds: number
  shieldT: number
  shieldCd: number
  invuln: number
  /** Vertical speed: one saved in the air comes down from there. */
  vy: number
  /** Slot of the weapon in hand. */
  held: number
  dashCd: number
}

/** What the waves, the score and the mods of a run were; the vote under way included. */
export interface SavedProgression {
  wave: number
  score: number
  phase: "idle" | "fighting" | "choosing" | "break" | "completed"
  breakLeft: number
  /** Kinds of zombies still to come in the wave. */
  queue: string[]
  /** Kinds of the last wave, drawn less often in the next one. */
  previous: string[]
  timer: number
  pace: number
  victoryLeft: number
  /** Mods on offer while `phase` is `choosing`: the same ones are found again. */
  offer?: string[]
  /** Seconds left to choose. */
  choiceLeft?: number
}

/** What shots tore off a body so far. */
export interface SavedWounds {
  head: boolean
  armLeft: boolean
  armRight: boolean
  legs: boolean
  holes: {
    x: number
    y: number
    front: boolean
  }[]
  /** Damage taken by each limb. */
  taken: {
    armLeft: number
    armRight: number
    legs: number
  }
}

export interface SavedEnemy {
  id: number
  kind: string
  x: number
  y: number
  z: number
  yaw: number
  hp: number
  maxHp: number
  /** As scaled by the wave and, for a boss, by his stage. */
  speed: number
  damage: number
  height: number
  /** Seconds left before the body is out of the ground. */
  spawnT: number
  spawnDuration: number
  attackCd: number
  touchCd: number
  avoidT: number
  avoidDir: number
  stuckT: number
  /** The boss that called it, `null` for the others. */
  summonedBy: number | null
  knock: {
    x: number
    z: number
    t: number
  } | null
  /** Absent on a body nothing tore. */
  wounds?: SavedWounds
  /** Blows started so far: a boss at 0 is still asleep. */
  seq: number
  /** The blow under way, and the seconds into it. */
  blow?: {
    clip: string
    elapsed: number
  }
  /** The king alone: his stage, his remaining invulnerability, the damage since his last kneel and the scene queued. */
  king?: {
    stage: number
    guardT: number
    since: number
    next: string
  }
  /** The tiger alone: seconds left before it gets up, `null` until it is woken. */
  delay?: number | null
}

export interface SavedChest {
  id: number
  x: number
  z: number
  style: string
  content: {
    type: string
    weaponId?: string
    rarity?: number
  }
  state: "closed" | "opening" | "open" | "emptied"
  /** Seconds left on the clock of its state. */
  left: number
}

export interface SavedPickup {
  id: number
  kind: string
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  life: number
  grounded: boolean
}

export interface SavedStation {
  kind: string
  x: number
  y: number
  z: number
  yaw: number
}

/** The map a run was played on, and its version: a run kept on another one is taken up from a safe place. */
export interface SavedMap {
  id: string
  version: number
}

export interface SavedRun {
  /** Seconds of gameplay since the start of the run: the sky follows them. */
  time: number
  hurt: number
  ownKills: number
  nightVision: boolean
  /** Seconds a dead player has been down, before a second wind. */
  deadTimer: number
  /** The map the run stands on; absent from the runs kept before maps were named. */
  map?: SavedMap
  /** The doors, gates and panes as they stand, in the map's own words; absent where nothing moves. */
  fixtures?: string
  player: SavedPlayer
  progression: SavedProgression
  enemies: SavedEnemy[]
  chests: SavedChest[]
  pickups: SavedPickup[]
  ground: SavedGroundWeapon[]
  /** The stations of a break, standing until it ends. */
  stations: SavedStation[]
  shop: {
    /** What the player killed in the wave, by kind of zombie: what it pays in ROY. */
    killed: Record<string, number>
    /** The wave is over and was not paid yet. */
    unpaid: boolean
    /** Choices of weapons paid for again, in the wave `wave`. */
    rerolls: {
      wave: number
      count: number
    }
  }
  chances: {
    bought: number
    givenUp: boolean
    /** Seconds left on the offer of a second chance, `null` without one. */
    offerLeft: number | null
  }
  /** Where each draw of the run stands, so that it goes on with the same ones. */
  random: {
    combat: number
    enemies: number
    waves: number
    loot: number
  }
}

/** Past these, a list is not a run: nothing of the game goes that far. */
const MOST = {
  weapons: 32,
  enemies: 128,
  chests: 1024,
  pickups: 128,
  ground: 64,
  stations: 16,
  queue: 512,
  holes: 64,
  entries: 32,
  kinds: 128,
  offer: 8,
  /** Characters of the state of every door, gate and pane of a map: a thousand changes, five characters each. */
  fixtures: 8192,
} as const

const name = isText(64, false)
const place = { x: isNumber, y: isNumber, z: isNumber }

/** Numbers, such as the levels of a tune; or short texts, such as a receipt. */
export const isTags: Check = isRecord(MOST.entries, 64, (value) => isNumber(value) || isText(128)(value))

export const isWeapon: Check = (value) => {
  const weapon = value as SavedWeapon

  return (
    isShape({ id: name, rarity: isCount, mag: nullable(isCount), ammo: nullable(isCount) }, ["tunes", "attachments", "tags", "magSize", "ammoMax"])(value) &&
    (weapon.tunes === undefined || isTags(weapon.tunes)) &&
    // A mount names an attachment: short keys, short values.
    // An attachment a mount at the most: the eleven of the game, and room for those to come.
    (weapon.attachments === undefined || isRecord(16, 16, isText(48, false))(weapon.attachments)) &&
    (weapon.tags === undefined || isTags(weapon.tags)) &&
    (weapon.magSize === undefined || nullable(isCount)(weapon.magSize)) &&
    (weapon.ammoMax === undefined || nullable(isCount)(weapon.ammoMax))
  )
}

const isWounds = isShape({
  head: isBoolean,
  armLeft: isBoolean,
  armRight: isBoolean,
  legs: isBoolean,
  holes: isList(MOST.holes, isShape({ x: isNumber, y: isNumber, front: isBoolean })),
  taken: isShape({ armLeft: isNumber, armRight: isNumber, legs: isNumber }),
})

const isEnemy: Check = (value) => {
  const enemy = value as SavedEnemy

  return (
    isShape(
      {
        id: isCount,
        kind: name,
        ...place,
        yaw: isNumber,
        hp: isAmount,
        maxHp: isAmount,
        speed: isAmount,
        damage: isAmount,
        height: isAmount,
        spawnT: isAmount,
        spawnDuration: isAmount,
        attackCd: isNumber,
        touchCd: isNumber,
        avoidT: isNumber,
        avoidDir: isNumber,
        stuckT: isAmount,
        summonedBy: nullable(isCount),
        knock: nullable(isShape({ x: isNumber, z: isNumber, t: isNumber })),
        seq: isCount,
      },
      ["wounds", "blow", "king", "delay"],
    )(value) &&
    (enemy.wounds === undefined || isWounds(enemy.wounds)) &&
    (enemy.blow === undefined || isShape({ clip: isText(64), elapsed: isAmount })(enemy.blow)) &&
    (enemy.king === undefined || isShape({ stage: isCount, guardT: isAmount, since: isAmount, next: isText(64) })(enemy.king)) &&
    (enemy.delay === undefined || nullable(isAmount)(enemy.delay))
  )
}

const isContent: Check = (value) => {
  const content = value as SavedChest["content"]

  return (
    isShape({ type: isText(32, false) }, ["weaponId", "rarity"])(value) &&
    (content.weaponId === undefined || isText(64, false)(content.weaponId)) &&
    (content.rarity === undefined || isCount(content.rarity))
  )
}

const isChest = isShape({
  id: isCount,
  x: isNumber,
  z: isNumber,
  style: isText(32),
  content: isContent,
  state: isOneOf("closed", "opening", "open", "emptied"),
  left: isAmount,
})

const isPickup = isShape({ id: isCount, kind: isText(32, false), ...place, vx: isNumber, vy: isNumber, vz: isNumber, life: isAmount, grounded: isBoolean })

const isGround: Check = (value) => isWeapon(value) && isShape(place)(value)

const isStation = isShape({ kind: isText(32, false), ...place, yaw: isNumber })

const isProgression: Check = (value) => {
  const { offer } = value as SavedProgression

  return (
    isShape(
      {
        wave: isCount,
        score: isCount,
        phase: isOneOf("idle", "fighting", "choosing", "break", "completed"),
        breakLeft: isNumber,
        queue: isList(MOST.queue, name),
        previous: isList(MOST.queue, name),
        timer: isNumber,
        pace: isNumber,
        victoryLeft: isNumber,
      },
      ["offer", "choiceLeft"],
    )(value) &&
    (offer === undefined || isList(MOST.offer, name)(offer))
  )
}

const isPlayer = isShape({
  ...place,
  yaw: isNumber,
  pitch: isNumber,
  hp: isAmount,
  maxHp: isAmount,
  alive: isBoolean,
  pending: isBoolean,
  winds: isCount,
  shieldT: isNumber,
  shieldCd: isNumber,
  invuln: isNumber,
  vy: isNumber,
  held: isCount,
  dashCd: isNumber,
})

const isMap: Check = isShape({ id: isText(64, false), version: isCount })

const isRun: Check = (value) => {
  const run = value as SavedRun

  return (
    isShape(
      {
        time: isAmount,
        hurt: isCount,
        ownKills: isCount,
        nightVision: isBoolean,
        deadTimer: isAmount,
        player: isPlayer,
        progression: isProgression,
        enemies: isList(MOST.enemies, isEnemy),
        chests: isList(MOST.chests, isChest),
        pickups: isList(MOST.pickups, isPickup),
        ground: isList(MOST.ground, isGround),
        stations: isList(MOST.stations, isStation),
        shop: isShape({ killed: isRecord(MOST.kinds, 64, isCount), unpaid: isBoolean, rerolls: isShape({ wave: isCount, count: isCount }) }),
        chances: isShape({ bought: isCount, givenUp: isBoolean, offerLeft: nullable(isAmount) }),
        random: isShape({ combat: isCount, enemies: isCount, waves: isCount, loot: isCount }),
      },
      ["map", "fixtures"],
    )(value) &&
    (run.map === undefined || isMap(run.map)) &&
    (run.fixtures === undefined || isText(MOST.fixtures)(run.fixtures))
  )
}

/** @returns The run, or `null` when `value` is not one. */
export const parseSavedRun = (value: unknown): SavedRun | null => {
  return isRun(value) ? (value as SavedRun) : null
}
