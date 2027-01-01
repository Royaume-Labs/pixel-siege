/*
 * A player who plays on another machine, as the others of a session know
 * them: where they stand and what they hold comes from the rows their machine
 * sends, and a blow or a shove that reaches them here is told to it, which
 * alone applies it.
 */
import { EventBus } from "@/game/core/event-bus"
import { Player, type PlayerPosture } from "@/game/entities/player/player"
import type { ActorDamageSource } from "@/game/entities/actor"
import type { EvadeKind } from "@/game/components/player/player-movement"
import { decodeLook, encodeLook } from "@/game/data/wardrobe"
import { attachmentsBack, attachmentsKey } from "@/game/weapons/attachments"
import type { WeaponRegistry } from "@/game/weapons/weapon-registry"
import type { Row } from "@/game/net/world-delta"
import type { Vector3Like } from "@/game/entities/entity"

/** What the machine of a stand-in is told in its place. */
export interface StandInLine {
  /** A blow of `damage` reached the player: their machine says what it took. */
  hurt(damage: number): void
  /** Thrown back by `(x, z)` and up at `launch`: their machine moves them. */
  shoved(x: number, z: number, launch: number): void
}

/** The line of a stand-in nothing reaches: the others of a guest, whom nobody fights here. */
export const UNREACHED: StandInLine = {
  hurt: () => {},
  shoved: () => {},
}

const GESTURE_CLIPS = new Set(["anim-gesture-fist-bump", "anim-gesture-middle-finger"])

export class StandInPlayer extends Player {
  /** For a stand-in: what its machine says it carries, as sent. Never `null`, which tells the player of this machine apart. */
  override kit: string | null = null
  /** Where what reaches them is told. */
  readonly line: StandInLine

  constructor(
    options: {
      id: number
      position: Vector3Like
    },
    line: StandInLine,
  ) {
    super({ id: options.id, events: new EventBus(), position: options.position })
    this.line = line
  }

  override isAttacked(damage: number, _source: ActorDamageSource = null) {
    if (this.isImmune()) return 0

    this.line.hurt(damage)
    return damage
  }

  override shove(x: number, z: number, launch: number) {
    this.line.shoved(x, z, launch)
  }

  /**
   * Stand as their machine says: the row of a pose. Without the registry of
   * weapons, they hold nothing: a row is words, and the words name a weapon
   * the game may no longer have.
   */
  follow(row: Row, weapons?: WeaponRegistry) {
    const number = (key: string) => Number(row[key]) || 0

    this.position.x = number("x")
    this.position.y = number("y")
    this.position.z = number("z")
    this.yaw = number("yaw")
    this.pitch = number("pitch")
    this.maxHp = number("maxHp") || this.maxHp
    this.hp = number("hp")
    this.alive = Boolean(row.alive)
    this.winds = number("winds")
    this.setPosture(row.posture as PlayerPosture)
    this.movement.moving = Boolean(row.moving)
    this.movement.walkPhase = number("walkPhase")
    this.handling.shots = number("shots")
    this.handling.reloads = number("reloads")
    this.handling.reloadSeconds = number("reloadSeconds")
    this.handling.aiming = Boolean(row.aiming)

    const look = String(row.look ?? "")
    if (look !== encodeLook(this.look)) this.look = decodeLook(look)

    const gesture = String(row.gesture ?? "")
    this.gesture = GESTURE_CLIPS.has(gesture) ? { clip: gesture, left: 1 } : null
    this.hurtT = number("hurtT")

    const evade = String(row.evade ?? "") as EvadeKind | ""
    if (!evade) this.movement.evade = null
    else if (this.movement.evade?.kind !== evade) {
      this.movement.startEvade(evade, 0, 0)
    }

    this.mods = String(row.mods ?? "")
      .split(",")
      .filter(Boolean)
    this.kit = String(row.kit ?? "")

    // The weapon they hold, with what they mounted on it.
    const held = String(row.weapon ?? "")
    const mounted = attachmentsBack(String(row.attachments ?? "")) ?? {}

    if (weapons && held && this.weaponry.current?.id !== held) {
      this.weaponry.reset()
      this.weaponry.pushStartingWeapon(weapons.createInstance(held, { mods: this.mods, attachments: mounted }))
    }

    const current = this.weaponry.current

    if (current && attachmentsKey(current.attachments) !== attachmentsKey(mounted)) {
      current.attachments = mounted
      current.refit(this.mods)
    }
  }
}
