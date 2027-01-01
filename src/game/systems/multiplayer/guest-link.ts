/*
 * A guest moves and shoots on its own machine, and mirrors everything the host
 * decides: enemies, waves, loot.
 */
import { CORE_EVENTS } from "@/game/core/constants"
import { killBy, reportPlayerKill } from "@/game/core/player-kill"
import { replicationClient } from "@/game/net/replication"
import type { Row } from "@/game/net/world-delta"
import { createDamageSource, DAMAGE_TYPES } from "@/game/weapons/damage"
import { LOOT_CONTAINERS } from "@/game/data/loot-containers"
import { chestStyle } from "@/game/data/loot-models"
import { Zombie } from "@/game/entities/enemy/zombies/index"
import { hurtPlayer } from "@/game/systems/enemies/enemy-system"
import { LootContainer } from "@/game/systems/progression/loot-container"
import type { Chest, Pickup } from "@/game/systems/progression/loot-system"
import { PROGRESSION_EVENTS, type MirroredRun } from "@/game/systems/progression/progression-system"
import type { Enemy } from "@/game/entities/enemy/enemy"
import type { StandInPlayer } from "@/game/entities/player/stand-in"
import type { Link, LinkContext } from "@/game/systems/multiplayer/context"
import type { GuestMessage, HostEvent, SceneAction } from "@/game/systems/multiplayer/messages"
import { playerRow, remotePlayer } from "@/game/systems/multiplayer/rows"
import { createPauseVote } from "@/game/systems/multiplayer/pause-vote"
import { createScene } from "@/game/systems/multiplayer/scene"

/** Seconds between two reports of the local player. */
const POSE_INTERVAL = 1 / 20

export const createGuestLink = (context: LinkContext): Link => {
  const { session, events, player } = context
  const remotes = new Map<number, StandInPlayer>()
  let others: StandInPlayer[] = []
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

  const receive = (event: HostEvent) => {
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
    } else if (event.to === session.id) {
      if (event.type === "restore") context.restore(event)
      else if (event.type === "reward") context.loot().receive(event.source, event.content)
      else if (event.type === "shove") player.shove(event.x, event.z, event.launch)
      // The host decided of the blow: the player feels it here.
      else hurtPlayer(player, player.isAttacked(event.damage, createDamageSource({ damageType: DAMAGE_TYPES.MELEE })), event.damage)
    }
  }

  /** The host owns the death: a hit that should kill counts for trophies. */
  const killed = new Set<number>()
  const reportKill = (enemy: Zombie, hit: number, source: unknown) => {
    // Capped as the host caps it.
    const damage = Math.min(hit, enemy.maxHit())

    if (damage < enemy.hp || killed.has(enemy.id)) return

    killed.add(enemy.id)
    reportPlayerKill(events, killBy(enemy, source, context.world))
    events.emit(CORE_EVENTS.ZOMBIE_KILLED, { kind: enemy.kind, wave: context.progression().wave || 1 })
  }

  /** Damage dealt here is reported: the host owns the health of its zombies, and says what they took. */
  const adopt = (id: number, row: Row) => {
    const enemy = context.enemies().adopt(id, String(row.kind), { x: Number(row.x), y: Number(row.y), z: Number(row.z) }, context.progression().wave || 1)

    // Every enemy of a run is a zombie: the registry knows no other kind.
    if (!(enemy instanceof Zombie)) return enemy

    enemy.line = {
      hit: (damage, source) => {
        if (damage > 0) send({ type: "hit", enemy: id, damage })
        reportKill(enemy, damage, source)
        return damage
      },
      tear: (hit, damage, source) => {
        if (source !== lastShot) shot++
        lastShot = source
        // What the host would have taken off: no blow of a zombie takes more than its share.
        send({ type: "wound", enemy: id, hit, damage: Math.min(damage, enemy.maxHit()), shot })
        reportKill(enemy, damage, source)
      },
    }
    enemies.set(id, enemy)
    return enemy
  }

  const mirrorEnemies = (rows: Readonly<Record<string, Row>>) => {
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
      ;(enemies.get(Number(key)) ?? adopt(Number(key), row)).follow(row)
    }
  }

  const mirrorLoot = () => {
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

  const mirrorPlayers = () => {
    const { players } = client.state

    for (const id of remotes.keys()) {
      if (!(id in players)) remotes.delete(id)
    }

    for (const [key, row] of Object.entries(players)) {
      const id = Number(key)

      if (id === session.id) continue

      const remote = remotes.get(id)
      if (remote) remote.follow(row, context.weapons)
      else remotes.set(id, remotePlayer(id, row, context.weapons))
    }

    others = [...remotes.values()]
  }

  const mirror = () => {
    const run = client.state.run[0]

    if (!run) return

    mirrorEnemies(client.state.enemies)
    mirrorLoot()
    mirrorPlayers()
    context.enemies().kills = Number(run.kills)
    context.progression().mirror(run as unknown as MirroredRun)
    context.gateSecondsOf?.(Number(run.gate))
    context.replay?.(run.fixtures)
  }

  return {
    role: "guest",
    get others() {
      return others
    },
    ask(action: "stand" | "jump" | "skip") {
      send({ type: "drop", action })
    },
    use() {
      send({ type: "use" })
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
