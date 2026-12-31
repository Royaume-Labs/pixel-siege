import { kitOf } from "@/game/systems/multiplayer/kit"
import { attachmentsBack, attachmentsKey } from "@/game/weapons/attachments"
import { decodeLook, encodeLook } from "@/game/data/wardrobe"
import { KingZombie, Zombie } from "@/game/entities/enemy/zombies/index"
import { createWounds, type Wounds } from "@/game/entities/enemy/wounds"
import type { Enemy } from "@/game/entities/enemy/enemy"
/* Players as rows of the replicated tables, both ways. */
import type { EvadeKind } from "@/game/components/player/player-movement"
import { Player } from "@/game/entities/player/player"
import { EventBus } from "@/game/core/event-bus"
import type { Row } from "@/game/net/world-delta"
import type { WeaponRegistry } from "@/game/weapons/weapon-registry"
import type { PlayerPosture } from "@/game/entities/player/player"

/** Centimetres are enough, and unmoved values cost nothing. */
export const round = (value: number) => Math.round(value * 100) / 100

const GESTURE_CLIPS = new Set(["anim-gesture-fist-bump", "anim-gesture-middle-finger"])
/** The wounds of a body nothing tore off yet: those of almost every row. */
const WHOLE = JSON.stringify({ ...createWounds(), burst: undefined })

const whole = ({ head, armLeft, armRight, legs, holes, taken }: Wounds) =>
  !head && !armLeft && !armRight && !legs && !holes.length && !taken.armLeft && !taken.armRight && !taken.legs

export const enemyRow = (enemy: Enemy): Row => {
  const { wounds } = enemy

  return {
    kind: enemy.kind,
    x: round(enemy.position.x),
    y: round(enemy.position.y),
    z: round(enemy.position.z),
    yaw: round(enemy.yaw),
    hp: Math.ceil(enemy.hp),
    maxHp: Math.ceil(enemy.maxHp),
    height: enemy.height,
    spawnT: round(Math.max(0, enemy.spawnT)),
    spawnDuration: enemy.spawnDuration,
    attackCd: round(Math.max(0, enemy.attackCd)),
    attackSeq: enemy instanceof Zombie ? enemy.attackSeq : 0,
    attackName: enemy instanceof Zombie ? enemy.attackName : "",
    stage: enemy instanceof KingZombie ? enemy.stage : 0,
    wounds: whole(wounds) ? WHOLE : JSON.stringify({ ...wounds, burst: undefined }),
  }
}

export const applyEnemyRow = (enemy: Enemy, row: Row) => {
  const number = (name: string) => Number(row[name])
  enemy.position.x = number("x")
  enemy.position.y = number("y")
  enemy.position.z = number("z")
  enemy.yaw = number("yaw")
  enemy.maxHp = number("maxHp")
  enemy.hp = number("hp")
  enemy.height = number("height")
  enemy.spawnT = number("spawnT")
  enemy.spawnDuration = number("spawnDuration")
  enemy.attackCd = number("attackCd")
  enemy.state = enemy.spawnT > 0 ? "spawning" : "moving"

  if (enemy instanceof Zombie) {
    enemy.attackSeq = number("attackSeq")
    enemy.attackName = String(row.attackName)
  }

  if (enemy instanceof KingZombie) enemy.stage = number("stage")

  if (row.wounds) {
    Object.assign(enemy.wounds, JSON.parse(row.wounds as string))
  }
}

export const playerRow = (player: Player): Row => {
  const { position, movement } = player
  return {
    x: round(position.x),
    y: round(position.y),
    z: round(position.z),
    yaw: round(player.yaw),
    pitch: round(player.pitch),
    hp: Math.ceil(player.hp),
    maxHp: player.maxHp,
    alive: player.alive,
    winds: player.winds,
    look: encodeLook(player.look),
    gesture: player.gesture?.clip ?? "",
    hurtT: round(player.hurtT),
    kit: player.kit ?? JSON.stringify(kitOf(player)),
    posture: player.posture,
    moving: movement.moving,
    walkPhase: round(movement.walkPhase),
    evade: movement.evade?.kind ?? "",
    shots: player.handling.shots,
    reloads: player.handling.reloads,
    reloadSeconds: round(player.handling.reloadSeconds),
    aiming: player.handling.aiming,
    // The weapon in hand, so that the others draw it, its skin and its attachments included.
    weapon: player.weaponry.current?.id ?? "",
    attachments: attachmentsKey(player.weaponry.current?.attachments),
    mods: player.mods.join(","),
  }
}

/** Stand-in for a player who plays on another machine. */
export const remotePlayer = (id: number, row: Row, weapons?: WeaponRegistry) => {
  const player = new Player({ id: id + 1, events: new EventBus() })
  applyRow(player, row, weapons)
  player.kit = String(row.kit ?? "")
  return player
}

export const applyRow = (player: Player, row: Row, weapons?: WeaponRegistry) => {
  const number = (key: string) => Number(row[key]) || 0
  player.position.x = number("x")
  player.position.y = number("y")
  player.position.z = number("z")
  player.yaw = number("yaw")
  player.pitch = number("pitch")
  player.maxHp = number("maxHp") || player.maxHp
  player.hp = number("hp")
  player.alive = Boolean(row.alive)
  player.winds = number("winds")
  player.setPosture(row.posture as PlayerPosture)
  player.movement.moving = Boolean(row.moving)
  player.movement.walkPhase = number("walkPhase")
  player.handling.shots = number("shots")
  player.handling.reloads = number("reloads")
  player.handling.reloadSeconds = number("reloadSeconds")
  player.handling.aiming = Boolean(row.aiming)
  const look = String(row.look ?? "")
  if (look !== encodeLook(player.look)) player.look = decodeLook(look)
  const gesture = String(row.gesture ?? "")
  player.gesture = GESTURE_CLIPS.has(gesture) ? { clip: gesture, left: 1 } : null
  player.hurtT = number("hurtT")
  const evade = String(row.evade ?? "") as EvadeKind | ""
  if (!evade) player.movement.evade = null
  else if (player.movement.evade?.kind !== evade) {
    player.movement.startEvade(evade, 0, 0)
  }
  player.mods = String(row.mods ?? "")
    .split(",")
    .filter(Boolean)

  // A stand-in holds the weapon its player holds, with what they mounted on it: without the registry, it holds nothing.
  const held = String(row.weapon ?? "")
  const mounted = attachmentsBack(String(row.attachments ?? "")) ?? {}

  if (weapons && held && player.weaponry.current?.id !== held) {
    player.weaponry.reset()
    player.weaponry.pushStartingWeapon(weapons.createInstance(held, { mods: player.mods }))
  }

  const current = player.weaponry.current
  if (current && attachmentsKey(current.attachments) !== attachmentsKey(mounted)) current.attachments = mounted
}
