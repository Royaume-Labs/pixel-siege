/*
 * The host runs the run: it simulates enemies, waves and loot for everyone,
 * publishes them, and takes what the others report about themselves.
 */
import { replicationHost } from "@/game/net/replication"
import { emptyState, type Row, type WorldState } from "@/game/net/world-delta"
import { createDamageSource, DAMAGE_TYPES } from "@/game/weapons/damage"
import { LOOT } from "@/game/data/loot"
import { chestStyle } from "@/game/data/loot-models"
import { PROGRESSION_EVENTS } from "@/game/systems/progression/progression-system"
import type { Player } from "@/game/entities/player/player"
import type { Link, LinkContext } from "@/game/systems/multiplayer/context"
import type { GuestMessage, HostEvent, Point, SceneAction } from "@/game/systems/multiplayer/messages"
import { applyRow, enemyRow, playerRow, remotePlayer, round } from "@/game/systems/multiplayer/rows"
import { createScene } from "@/game/systems/multiplayer/scene"
import { parkedPlayer } from "@/game/systems/multiplayer/checkpoint"
import { createPauseVote } from "@/game/systems/multiplayer/pause-vote"

/** Seconds between two snapshots. */
export const SNAPSHOT_INTERVAL = 1 / 15
/** Seconds between two states kept by the server. */
export const CHECKPOINT_INTERVAL = 2
/** Slack on reach checks: the other player moved since. */
const REACH_SLACK = 2

export function createHostLink(context: LinkContext): Link {
  const { session, events, player } = context
  const remotes = new Map<number, Player>()
  let others: Player[] = []
  let outbox: HostEvent[] = []
  let timer = 0
  let checkpointTimer = 0

  const scene = createScene(context, (action) => outbox.push({ ...action, from: session.id }))
  const pause = createPauseVote()
  const host = replicationHost(session, receive, (id) => {
    // Kept for when this player comes back.
    const gone = remotes.get(id)
    const was = pause.frozen(others)
    if (gone) context.park(id, parkedPlayer(gone))
    remotes.delete(id)
    others = [...remotes.values()]
    pause.forget(id)
    // One less to wait for: a squad frozen on them goes on, and the server's copy of the run says so.
    if (was !== pause.frozen(others)) checkpoint()
  })
  const frozen = () => pause.frozen(others)

  /** Damage dealt here to a stand-in is felt on its own machine. */
  function welcome(id: number, row: Row) {
    const remote = remotePlayer(id, row, context.weapons)
    remote.isAttacked = (damage) => {
      if (remote.isImmune()) return 0

      outbox.push({ type: "hurt", to: id, damage })
      return damage
    }
    remote.shove = (x, z, launch) => {
      outbox.push({ type: "shove", to: id, x, z, launch })
    }
    remotes.set(id, remote)
    others = [...remotes.values()]
    const saved = context.rejoin?.(id)
    if (saved) outbox.push({ type: "restore", to: id, ...saved })
  }

  /** The next wave is called from the beacon at `at`: the run decides of it here, and every machine draws the storm. */
  function call(at: Point) {
    const place = [at?.x, at?.y, at?.z]
    const storm = place.every((value) => typeof value === "number" && Number.isFinite(value)) ? context.progression().call({ x: at.x, y: at.y, z: at.z }) : null

    if (storm) {
      outbox.push({ type: "storm", ...storm })
      publish()
    }
  }

  function receive(from: number, data: unknown) {
    const message = data as GuestMessage
    const remote = remotes.get(from)

    if (message.type === "ready") return host.resync()
    if (message.type === "pose") {
      if (remote) {
        applyRow(remote, message.row, context.weapons)
        remote.kit = String(message.row.kit ?? "")
      } else welcome(from, message.row)

      return
    }
    if (!remote) return
    if (message.type === "vote") {
      // Counted here alone: the vote decides for the whole squad.
      try {
        context.progression().countVote(message.mod)
        publish()
      } catch {
        // Not on offer, or voted twice: the vote of that player is lost.
      }

      return
    }
    if (message.type === "call") {
      call(message.at)
      return
    }
    if (message.type === "pause") {
      // Said at once: a host behind their own menu sends no snapshot.
      const was = frozen()
      pause.set(from, message.paused)
      outbox.push({ ...message, from })
      publish()
      // The squad froze, or went on: the server's copy of the run says which at once.
      if (was !== frozen()) checkpoint()
      return
    }
    if (message.type === "drop") {
      context.dropAction?.(from, message.action)
      return
    }

    const near = (x: number, z: number, reach: number) => Math.hypot(remote.position.x - x, remote.position.z - z) < reach + REACH_SLACK

    if (message.type === "hit" || message.type === "wound") {
      const enemy = context.enemies().enemies.find((enemy) => enemy.id === message.enemy)

      if (!enemy) return

      if (message.type === "wound") {
        enemy.wound(message.hit, message.damage, `${from}:${message.shot}`)
      } else {
        enemy.isAttacked(message.damage, createDamageSource({ attacker: remote, damageType: DAMAGE_TYPES.PROJECTILE }))
      }
    } else if (message.type === "open") {
      const loot = context.loot()
      const chest = loot.chests.find((chest) => chest.id === message.chest)

      if (!chest || !near(chest.x, chest.z, LOOT.chest.openRadius)) return

      loot.open(chest, (content) => {
        outbox.push({ type: "reward", to: from, source: "chest", content })

        if (content.type === "points") {
          context.progression().addScore(LOOT.chest.points)
        }
      })
    } else if (message.type === "take") {
      const loot = context.loot()
      const pickup = loot.pickups.find(({ id }) => id === message.pickup)

      if (!pickup || !near(pickup.x, pickup.z, LOOT.pickup.collectRadius)) return

      const content = { type: loot.take(pickup.id)! }
      outbox.push({ type: "reward", to: from, source: "pickup", content })
    } else {
      scene.apply(message)
      outbox.push({ ...message, from })
    }
  }

  function state(): WorldState {
    const world = emptyState()
    const table = <T>(name: keyof WorldState, items: readonly T[], id: (item: T, index: number) => number, row: (item: T) => Row) => {
      const rows: Record<string, Row> = {}
      items.forEach((item, index) => (rows[id(item, index)] = row(item)))
      Object.assign(world, { [name]: rows })
    }
    const enemies = context.enemies()
    const loot = context.loot()
    const progression = context.progression()
    table("players", [player, ...others], (other) => (other === player ? session.id : other.id - 1), playerRow)
    table(
      "enemies",
      enemies.enemies.filter((enemy) => enemy.alive),
      (enemy) => enemy.id,
      enemyRow,
    )
    table(
      "chests",
      loot.chests,
      (chest) => chest.id,
      ({ x, z, content, container, style }) => ({
        x: round(x),
        z: round(z),
        content: content.type,
        weapon: content.weaponId ?? "",
        style: chestStyle(style),
        state: container.state,
      }),
    )
    table(
      "pickups",
      loot.pickups,
      (pickup) => pickup.id,
      ({ kind, x, y, z }) => ({ kind, x: round(x), y: round(y), z: round(z) }),
    )
    Object.assign(world, {
      run: {
        0: {
          wave: progression.wave,
          score: progression.score,
          phase: progression.phase,
          breakLeft: Math.ceil(progression.breakLeft),
          pending: progression.pending,
          kills: enemies.kills,
          ...progression.voteRow(),
        },
      },
    })
    return world
  }

  function checkpoint() {
    const data = context.checkpoint(others.map((other) => [other.id - 1, parkedPlayer(other)]))
    if (data) session.send({ type: "checkpoint", data })
  }

  /** A finished run is not to be found again. */
  function finish(victory: boolean) {
    outbox.push({ type: "end", victory })
    publish()
    session.send({ type: "checkpoint", data: null })
  }

  function publish() {
    const drop = context.drop?.()

    if (drop) {
      outbox.push({ type: "drop", state: drop.mirror(), skipped: drop.skipped })
    }

    host.publish(state(), outbox)
    outbox = []
  }

  const stop = events.on(PROGRESSION_EVENTS.RUN_COMPLETED, () => finish(true))

  return {
    role: "host",
    get others() {
      return others
    },
    act(action: SceneAction) {
      outbox.push({ ...action, from: session.id })
    },
    setPaused(paused) {
      const was = frozen()
      pause.setLocal(paused)
      outbox.push({ type: "pause", paused, from: session.id })
      publish()
      // The squad froze, or went on: the server's copy of the run says which at once.
      if (was !== frozen()) checkpoint()
    },
    frozen,
    vote: (mod) => {
      context.progression().chooseMod(mod)
      // The others show the new count at once.
      publish()
    },
    call,
    update(dt) {
      scene.watch()
      // The run is lost once nobody stands nor can get back up.
      const progression = context.progression()

      if (progression.phase !== "idle" && player.out && others.every((other) => other.out)) {
        finish(false)
        context.end()
        return
      }

      // Everybody is in their pause menu: the waves, the clock and the server's copy wait.
      if (frozen()) return

      checkpointTimer -= dt

      if (checkpointTimer <= 0 && progression.phase !== "completed") {
        checkpointTimer = CHECKPOINT_INTERVAL
        checkpoint()
      }

      timer -= dt

      if (timer > 0) return

      timer = SNAPSHOT_INTERVAL
      publish()
    },
    checkpoint,
    dispose() {
      stop()
      host.dispose()
    },
  }
}
