/* Players and zombies as rows of the replicated tables: a row is written here, and read by the entity itself (`follow`). */
import { kitOf } from "@/game/systems/multiplayer/kit"
import { encodeLook } from "@/game/data/wardrobe"
import type { Enemy } from "@/game/entities/enemy/enemy"
import { isStagedBoss } from "@/game/entities/enemy/staged-boss"
import { Zombie } from "@/game/entities/enemy/zombies/index"
import { createWounds, type Wounds } from "@/game/entities/enemy/wounds"
import type { Player } from "@/game/entities/player/player"
import { StandInPlayer, UNREACHED, type StandInLine } from "@/game/entities/player/stand-in"
import { playerOfSeat } from "@/game/net/seats"
import { attachmentsKey } from "@/game/weapons/attachments"
import type { Row } from "@/game/net/world-delta"
import type { WeaponRegistry } from "@/game/weapons/weapon-registry"

/** Centimetres are enough, and unmoved values cost nothing. */
export const round = (value: number) => Math.round(value * 100) / 100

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
    stage: isStagedBoss(enemy) ? enemy.stage : 0,
    wounds: whole(wounds) ? WHOLE : JSON.stringify({ ...wounds, burst: undefined }),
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

/**
 * A stand-in for the player at seat `id` on another machine, standing as
 * their first row says; with the registry of weapons, holding what it says
 * they hold. `line` is where what reaches them is told: a host forwards it
 * to their machine, a guest has nobody to forward anything to.
 */
export const remotePlayer = (id: number, row: Row, weapons?: WeaponRegistry, line: StandInLine = UNREACHED): StandInPlayer => {
  const player = new StandInPlayer(
    {
      id: playerOfSeat(id),
      position: { x: 0, y: 0, z: 0 },
    },
    line,
  )
  player.follow(row, weapons)
  return player
}
