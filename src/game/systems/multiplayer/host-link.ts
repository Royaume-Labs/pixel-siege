/*
 * The host runs the run: it simulates enemies, waves and loot for everyone,
 * publishes them, and takes what the others report about themselves.
 */
import { replicationHost } from "@/game/net/replication"
import { seatOf } from "@/game/net/seats"
import type { Row } from "@/game/net/world-delta"
import { createDamageSource, DAMAGE_TYPES } from "@/game/weapons/damage"
import { LOOT } from "@/game/data/loot"
import { PROGRESSION_EVENTS } from "@/game/systems/progression/progression-system"
import type { StandInPlayer } from "@/game/entities/player/stand-in"
import type { Link, LinkContext } from "@/game/systems/multiplayer/context"
import type { GuestMessage, HostEvent, Point, SceneAction } from "@/game/systems/multiplayer/messages"
import { remotePlayer } from "@/game/systems/multiplayer/rows"
import { worldStateOf } from "@/game/systems/multiplayer/host-state"
import { createScene } from "@/game/systems/multiplayer/scene"
import { parkedPlayer } from "@/game/systems/multiplayer/checkpoint"
import { createPauseVote } from "@/game/systems/multiplayer/pause-vote"

/** Seconds between two snapshots. */
export const SNAPSHOT_INTERVAL = 1 / 15
/** Seconds between two states kept by the server. */
export const CHECKPOINT_INTERVAL = 2
/** Slack on reach checks: the other player moved since. */
const REACH_SLACK = 2

export const createHostLink = (context: LinkContext): Link => {
  const { session, events, player } = context
  const remotes = new Map<number, StandInPlayer>()
  let others: StandInPlayer[] = []
  let outbox: HostEvent[] = []
  let timer = 0
  let checkpointTimer = 0

  const scene = createScene(context, (action) => outbox.push({ ...action, from: session.id }))
  const pause = createPauseVote()
  // What a guest says comes as words off the wire: the relay forwards, it does not check.
  const receive = (from: number, data: unknown) => {
    const message = data as GuestMessage
    const remote = remotes.get(from)

    if (message.type === "ready") return host.resync()
    if (message.type === "pose") {
      if (remote) remote.follow(message.row, context.weapons)
      else welcome(from, message.row)

      return
    }
    if (!remote) return
    if (message.type === "vote") {
      // Counted here alone: the vote decides for the whole squad. A mod that is not on offer is no vote, and counts for nothing.
      const progression = context.progression()

      if (progression.offers(message.mod)) {
        progression.countVote(message.mod)
        publish()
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
    if (message.type === "use") {
      // Decided here from where that player stands, not from what they say.
      context.use?.(remote)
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

      // Gone meanwhile, taken by another: nothing to hand over.
      const kind = loot.take(pickup.id)

      if (kind) outbox.push({
        type: "reward",
        to: from,
        source: "pickup",
        content: { type: kind },
      })
    } else {
      scene.apply(message)
      outbox.push({ ...message, from })
    }
  }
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

  /** A player arrives: a blow or a shove that reaches their stand-in here is felt on their machine, and what was kept for them is given back. */
  const welcome = (id: number, row: Row) => {
    const remote = remotePlayer(
      id,
      row,
      context.weapons,
      // Told here, applied there: their machine alone says what they took.
      {
        hurt: (damage) => void outbox.push({ type: "hurt", to: id, damage }),
        shoved: (x, z, launch) => void outbox.push({ type: "shove", to: id, x, z, launch }),
      },
    )

    remotes.set(id, remote)
    others = [...remotes.values()]
    const saved = context.rejoin?.(id)
    if (saved) outbox.push({ type: "restore", to: id, ...saved })
  }

  /** The next wave is called from the beacon at `at`: the run decides of it here, and every machine draws the storm. */
  const call = (at: Point) => {
    const place = [at?.x, at?.y, at?.z]
    const storm = place.every((value) => typeof value === "number" && Number.isFinite(value)) ? context.progression().call({ x: at.x, y: at.y, z: at.z }) : null

    if (storm) {
      outbox.push({ type: "storm", ...storm })
      publish()
    }
  }

  const checkpoint = () => {
    const data = context.checkpoint(
      others.map((other) => [
        seatOf(other.id),
        parkedPlayer(other),
      ]),
    )
    if (data) session.send({ type: "checkpoint", data })
  }

  /** A finished run is not to be found again. */
  const finish = (victory: boolean) => {
    outbox.push({ type: "end", victory })
    publish()
    session.send({ type: "checkpoint", data: null })
  }

  const publish = () => {
    const drop = context.drop?.()

    if (drop) {
      outbox.push({ type: "drop", state: drop.mirror(), skipped: drop.skipped })
    }

    host.publish(worldStateOf(context, others), outbox)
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
    setDown(
      id: number,
      at: {
        x: number
        z: number
      },
    ) {
      // As one who takes their seat again is set down: the machine of a player owns where they stand.
      const remote = remotes.get(id)
      if (remote) outbox.push({
        type: "restore",
        to: id,
        kit: null,
        place: { ...parkedPlayer(remote), x: at.x, y: context.world.heightAt(at.x, at.z), z: at.z },
      })
    },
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
