/* Players as rows of the replicated tables, both ways. */
import type { EvadeKind } from '../../components/player/player-movement.ts'
import { Player } from '../../entities/player/player.ts'
import { EventBus } from '../../core/event-bus.ts'
import type { Row } from '../../net/world-delta.ts'
import type { PlayerPosture } from '../../entities/player/player.ts'

/** Centimetres are enough, and unmoved values cost nothing. */
export const round = (value: number) => Math.round(value * 100) / 100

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
    body: player.body,
    hairDye: player.hairDye,
    posture: player.posture,
    moving: movement.moving,
    walkPhase: round(movement.walkPhase),
    evade: movement.evade?.kind ?? '',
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
  player.setPosture(row.posture as PlayerPosture)
  player.movement.moving = Boolean(row.moving)
  player.movement.walkPhase = number('walkPhase')
  const evade = String(row.evade ?? '') as EvadeKind | ''
  if (!evade) player.movement.evade = null
  else if (player.movement.evade?.kind !== evade) {
    player.movement.startEvade(evade, 0, 0)
  }
  player.mods = String(row.mods ?? '')
    .split(',')
    .filter(Boolean)
}
