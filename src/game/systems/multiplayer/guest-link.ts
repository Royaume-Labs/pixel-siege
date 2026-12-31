/*
 * A guest moves and shoots on its own machine, and mirrors everything the host
 * decides: enemies, waves, loot.
 */
import { MAX_HIT_SHARE } from "@/game/data/zombies/spawn-rules"
import { CORE_EVENTS } from "@/game/core/constants"
import type { DamageSource } from "@/game/weapons/damage"
import { replicationClient } from "@/game/net/replication"
import type { Row } from "@/game/net/world-delta"
import { createDamageSource, DAMAGE_TYPES } from "@/game/weapons/damage"
import { ENEMY_TUNING } from "@/game/data/enemy-tuning"
import { LOOT_CONTAINERS } from "@/game/data/loot-containers"
import { chestStyle } from "@/game/data/loot-models"
import { ENEMY_EVENTS } from "@/game/systems/enemies/enemy-system"
import { LootContainer } from "@/game/systems/progression/loot-container"
import type { Chest, Pickup } from "@/game/systems/progression/loot-system"
import { PROGRESSION_EVENTS, type MirroredRun } from "@/game/systems/progression/progression-system"
import { zoneAt } from "@/game/world/royaume/zones"
import type { Enemy } from "@/game/entities/enemy/enemy"
import type { Player } from "@/game/entities/player/player"
import type { Link, LinkContext } from "@/game/systems/multiplayer/context"
import type { GuestMessage, HostEvent, SceneAction } from "@/game/systems/multiplayer/messages"
import { applyEnemyRow, applyRow, playerRow, remotePlayer } from "@/game/systems/multiplayer/rows"
import { createPauseVote } from "@/game/systems/multiplayer/pause-vote"
import { createScene } from "@/game/systems/multiplayer/scene"

/** Seconds between two reports of the local player. */
const POSE_INTERVAL = 1 / 20

export function createGuestLink(context: LinkContext): Link {
  const { session, events, player } = context
  const remotes = new Map<number, Player>()
  let others: Player[] = []
  const enemies = new Map<number, Enemy>()
  const requested = new Set<number>()
  let timer = 0
  let shot = 0
  let lastShot: unknown
  let over = false

  const send = (message: GuestMessage) => client.sendInput(message)
  const pause = createPauseVote()
  const scene = createScene(context, send)
  const client = replicationClient(session, (event) => receive(event as HostEvent))

  context.loot().requests = {
    open: (chest) => send({ type: "open", chest: chest.id }),
    take: (pickup) => {
      if (requested.has(pickup.id)) return

      requested.add(pickup.id)
      send({ type: "take", pickup: pickup.id })
    },
  }
  send({ type: "ready" })

  function receive(event: HostEvent) {
    if ("from" in event) {
      if (event.type === "pause") {
        pause.set(event.from, event.paused)
        return
      }
      // Our own changes come back: they are already done.
      if (event.from !== session.id) scene.apply(event)
      return
    }

    if (event.type === "drop") {
      const drop = context.drop?.()
      drop?.apply(event.state)
      if (event.skipped) drop?.skip()
    } else if (event.type === "storm") {
      // The host decided where the lightning strikes: the storm is played here like on its machine.
      events.emit(PROGRESSION_EVENTS.WAVE_CALLED, { at: event.at, strikes: event.strikes })
    } else if (event.type === "end") {
      over = true
      if (event.victory) context.progression().phase = "completed"
    } else if (event.to !== session.id) {
      return
    } else if (event.type === "restore") {
      context.restore(event)
    } else if (event.type === "reward") {
      context.loot().receive(event.source, event.content)
    } else if (event.type === "shove") {
      player.shove(event.x, event.z, event.launch)
    } else if (player.isAttacked(event.damage, createDamageSource({ damageType: DAMAGE_TYPES.MELEE })) > 0) {
      player.invuln = ENEMY_TUNING.playerInvulnerability
      player.hurtT = ENEMY_TUNING.playerHurtTime
      events.emit(ENEMY_EVENTS.PLAYER_HURT, { damage: event.damage })
    }
  }

  /** The host owns the death: a hit that should kill counts for trophies. */
  const killed = new Set<number>()
  function reportKill(
    enemy: {
      id: number
      hp: number
      maxHp: number
      kind: string
      position: {
        x: number
        z: number
      }
    },
    hit: number,
    source: unknown,
  ) {
    // The host caps what one hit takes from a zombie.
    const damage = Math.min(hit, enemy.maxHp * MAX_HIT_SHARE)
    const weapon = (source as DamageSource | null)?.weaponId

    if (!weapon || damage < enemy.hp || killed.has(enemy.id)) return

    killed.add(enemy.id)
    events.emit(CORE_EVENTS.WEAPON_KILL, { weaponId: weapon })
    events.emit(CORE_EVENTS.PLAYER_KILL, {
      kind: enemy.kind,
      weapon,
      critical: (source as DamageSource).critical,
      zone: zoneAt(enemy.position.x, enemy.position.z).kind,
    })
    events.emit(CORE_EVENTS.ZOMBIE_KILLED, { kind: enemy.kind, wave: context.progression().wave || 1 })
  }

  /** Damage dealt here is reported: the host owns the health of enemies. */
  function adopt(id: number, row: Row) {
    const enemy = context.enemies().adopt(id, row.kind as string, { x: Number(row.x), y: Number(row.y), z: Number(row.z) }, context.progression().wave || 1)
    enemy.isAttacked = (damage, source) => {
      if (damage > 0) send({ type: "hit", enemy: id, damage })
      reportKill(enemy, damage, source)
      return damage
    }
    enemy.wound = (hit, damage, source) => {
      if (source !== lastShot) shot++
      lastShot = source
      // What the host would have taken off: no blow of a zombie takes more than its share.
      send({ type: "wound", enemy: id, hit, damage: Math.min(damage, enemy.maxHp * MAX_HIT_SHARE), shot })
      reportKill(enemy, damage, source)
    }
    enemies.set(id, enemy)
    return enemy
  }

  function mirrorEnemies(rows: Readonly<Record<string, Row>>) {
    for (const [id, enemy] of enemies) {
      if (id in rows) continue
      // Seen dead for one frame, then gone.
      if (enemy.alive) {
        enemy.alive = false
        enemy.hp = 0
        events.emit("enemy-fell", { enemy })
      } else {
        context.enemies().release(enemy)
        enemies.delete(id)
      }
    }

    for (const [key, row] of Object.entries(rows)) {
      const enemy = enemies.get(Number(key)) ?? adopt(Number(key), row)
      applyEnemyRow(enemy, row)
    }
  }

  function mirrorLoot() {
    const loot = context.loot()
    const { chests, pickups } = client.state
    const known = new Map(loot.chests.map((chest) => [chest.id, chest]))
    loot.chests.length = 0

    for (const [key, row] of Object.entries(chests)) {
      const chest: Chest = known.get(Number(key)) ?? {
        id: Number(key),
        x: Number(row.x),
        z: Number(row.z),
        content: { type: row.content as string, weaponId: (row.weapon as string) || undefined },
        style: chestStyle(String(row.style)),
        container: new LootContainer(LOOT_CONTAINERS.chest),
      }
      chest.container.state = row.state as LootContainer["state"]
      loot.chests.push(chest)
    }

    loot.pickups.length = 0

    for (const [key, row] of Object.entries(pickups)) {
      loot.pickups.push({ id: Number(key), kind: row.kind, x: row.x, y: row.y, z: row.z } as Pickup)
    }
  }

  function mirrorPlayers() {
    const { players } = client.state

    for (const id of remotes.keys()) {
      if (!(id in players)) remotes.delete(id)
    }

    for (const [key, row] of Object.entries(players)) {
      const id = Number(key)

      if (id === session.id) continue

      const remote = remotes.get(id)
      if (remote) applyRow(remote, row, context.weapons)
      else remotes.set(id, remotePlayer(id, row, context.weapons))
    }

    others = [...remotes.values()]
  }

  function mirror() {
    const run = client.state.run[0]

    if (!run) return

    mirrorEnemies(client.state.enemies)
    mirrorLoot()
    mirrorPlayers()
    context.enemies().kills = Number(run.kills)
    context.progression().mirror(run as unknown as MirroredRun)
  }

  return {
    role: "guest",
    get others() {
      return others
    },
    ask(action: "stand" | "jump" | "skip") {
      send({ type: "drop", action })
    },
    act(action: SceneAction) {
      send(action)
    },
    setPaused(paused) {
      pause.setLocal(paused)
      send({ type: "pause", paused })
    },
    frozen: () => pause.frozen(others),
    vote: (mod) => {
      context.progression().voteMod(mod)
      send({ type: "vote", mod })
    },
    call: (at) => {
      send({ type: "call", at })
    },
    update(dt) {
      scene.watch()
      mirror()

      if (over) {
        context.end()
        return
      }

      // Everybody is in their pause menu: nothing is asked of the host.
      if (pause.frozen(others)) return

      timer -= dt

      if (timer > 0) return

      timer = POSE_INTERVAL
      send({ type: "pose", row: playerRow(player) })
    },
    dispose() {
      client.dispose()
    },
  }
}
