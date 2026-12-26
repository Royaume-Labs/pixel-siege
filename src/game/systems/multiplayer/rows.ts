import { kitOf } from './kit.ts'
import { decodeLook, encodeLook } from '../../data/wardrobe.ts'
import { KingZombie, Zombie } from '../../entities/enemy/zombies/index.ts'
import { MegaBoss } from '../../entities/enemy/mega-boss.ts'
import type { Enemy } from '../../entities/enemy/enemy.ts'
import { validateEquipmentList } from '../../data/character-equipment.ts'
/* Players as rows of the replicated tables, both ways. */
import type { EvadeKind } from '../../components/player/player-movement.ts'
import { Player } from '../../entities/player/player.ts'
import { EventBus } from '../../core/event-bus.ts'
import type { Row } from '../../net/world-delta.ts'
import type { PlayerPosture } from '../../entities/player/player.ts'

/** Centimetres are enough, and unmoved values cost nothing. */
export const round = (value: number) => Math.round(value * 100) / 100

const GESTURE_CLIPS = new Set([
  'anim-gesture-fist-bump',
  'anim-gesture-middle-finger',
])

export function enemyRow(enemy: Enemy): Row {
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
    fireCd: round(Math.max(0, enemy.fireCd)),
    attackSeq: enemy instanceof Zombie ? enemy.attackSeq : 0,
    attackName: enemy instanceof Zombie ? enemy.attackName : '',
    stage:
      enemy instanceof MegaBoss || enemy instanceof KingZombie
        ? enemy.stage
        : 0,
    summonT: enemy instanceof MegaBoss ? round(Math.max(0, enemy.summonT)) : 0,
    wounds: enemy.wounds
      ? JSON.stringify({ ...enemy.wounds, burst: undefined })
      : '',
  }
}

export function applyEnemyRow(enemy: Enemy, row: Row) {
  const number = (name: string) => Number(row[name])
  enemy.position.x = number('x')
  enemy.position.y = number('y')
  enemy.position.z = number('z')
  enemy.yaw = number('yaw')
  enemy.maxHp = number('maxHp')
  enemy.hp = number('hp')
  enemy.height = number('height')
  enemy.spawnT = number('spawnT')
  enemy.spawnDuration = number('spawnDuration')
  enemy.attackCd = number('attackCd')
  enemy.fireCd = number('fireCd')
  enemy.state = enemy.spawnT > 0 ? 'spawning' : 'moving'
  if (enemy instanceof Zombie) {
    enemy.attackSeq = number('attackSeq')
    enemy.attackName = String(row.attackName)
  }
  if (enemy instanceof KingZombie) enemy.stage = number('stage')
  if (enemy instanceof MegaBoss) {
    enemy.stage = number('stage')
    enemy.summonT = number('summonT')
  }
  if (row.wounds) {
    Object.assign(enemy.wounds!, JSON.parse(row.wounds as string))
  }
}

export function playerRow(player: Player): Row {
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
    body: player.body,
    hairDye: player.hairDye,
    outfit: player.outfit.join(','),
    camo: player.camo,
    look: encodeLook(player.look),
    gesture: player.gesture?.clip ?? '',
    hurtT: round(player.hurtT),
    kit: player.kit ?? JSON.stringify(kitOf(player)),
    posture: player.posture,
    moving: movement.moving,
    walkPhase: round(movement.walkPhase),
    evade: movement.evade?.kind ?? '',
    shots: player.handling.shots,
    reloads: player.handling.reloads,
    reloadSeconds: round(player.handling.reloadSeconds),
    aiming: player.handling.aiming,
    mods: player.mods.join(','),
  }
}

/** Stand-in for a player who plays on another machine. */
export function remotePlayer(id: number, row: Row) {
  const player = new Player({
    id: id + 1,
    events: new EventBus(),
    body: row.body as string,
    hairDye: row.hairDye as string,
  })
  applyRow(player, row)
  player.kit = String(row.kit ?? '')
  return player
}

export function applyRow(player: Player, row: Row) {
  const number = (key: string) => Number(row[key]) || 0
  player.position.x = number('x')
  player.position.y = number('y')
  player.position.z = number('z')
  player.yaw = number('yaw')
  player.pitch = number('pitch')
  player.maxHp = number('maxHp') || player.maxHp
  player.hp = number('hp')
  player.alive = Boolean(row.alive)
  player.winds = number('winds')
  player.setPosture(row.posture as PlayerPosture)
  player.movement.moving = Boolean(row.moving)
  player.movement.walkPhase = number('walkPhase')
  player.handling.shots = number('shots')
  player.handling.reloads = number('reloads')
  player.handling.reloadSeconds = number('reloadSeconds')
  player.handling.aiming = Boolean(row.aiming)
  const outfit = String(row.outfit ?? '')
  if (outfit !== player.outfit.join(',')) {
    const ids = outfit.split(',').filter(Boolean)
    // What another machine says it wears is only taken when it can be worn.
    if (validateEquipmentList(ids).length === 0) player.outfit = ids
  }
  player.camo = String(row.camo ?? '')
  const look = String(row.look ?? '')
  if (look !== encodeLook(player.look)) player.look = decodeLook(look)
  const gesture = String(row.gesture ?? '')
  player.gesture = GESTURE_CLIPS.has(gesture)
    ? { clip: gesture, left: 1 }
    : null
  player.hurtT = number('hurtT')
  const evade = String(row.evade ?? '') as EvadeKind | ''
  if (!evade) player.movement.evade = null
  else if (player.movement.evade?.kind !== evade) {
    player.movement.startEvade(evade, 0, 0)
  }
  player.mods = String(row.mods ?? '')
    .split(',')
    .filter(Boolean)
}
