/*
 * The host runs the run: it simulates enemies, waves and loot for everyone,
 * publishes them, and takes what the others report about themselves.
 */
import { KingZombie, Zombie } from '../../entities/enemy/zombies/index.ts'
import { replicationHost } from '../../net/replication.ts'
import { emptyState, type Row, type WorldState } from '../../net/world-delta.ts'
import { createDamageSource, DAMAGE_TYPES } from '../../weapons/damage.ts'
import { MegaBoss } from '../../entities/enemy/mega-boss.ts'
import { LOOT } from '../../data/loot.ts'
import { MISSILE_EVENTS } from '../missile-system.ts'
import { PROGRESSION_EVENTS } from '../progression/progression-system.ts'
import type { Player } from '../../entities/player/player.ts'
import type { Link, LinkContext } from './context.ts'
import type { GuestMessage, HostEvent, SceneAction } from './messages.ts'
import { applyRow, playerRow, remotePlayer, round } from './rows.ts'
import { createScene } from './scene.ts'

/** Seconds between two snapshots. */
export const SNAPSHOT_INTERVAL = 1 / 15
/** Slack on reach checks: the other player moved since. */
const REACH_SLACK = 2

export function createHostLink(context: LinkContext): Link {
  const { session, events, player } = context
  const remotes = new Map<number, Player>()
  let others: Player[] = []
  let outbox: HostEvent[] = []
  let timer = 0

  const scene = createScene(context, (action) =>
    outbox.push({ ...action, from: session.id }),
  )
  const host = replicationHost(session, receive, (id) => {
    remotes.delete(id)
    others = [...remotes.values()]
  })

  /** Damage dealt here to a stand-in is felt on its own machine. */
  function welcome(id: number, row: Row) {
    const remote = remotePlayer(id, row)
    remote.isAttacked = (damage) => {
      if (remote.isImmune()) return 0
      outbox.push({ type: 'hurt', to: id, damage })
      return damage
    }
    remote.shove = (x, z, launch) => {
      outbox.push({ type: 'shove', to: id, x, z, launch })
    }
    remotes.set(id, remote)
    others = [...remotes.values()]
    const saved = context.rejoin?.()
    if (saved) outbox.push({ type: 'restore', to: id, ...saved })
  }

  function receive(from: number, data: unknown) {
    const message = data as GuestMessage
    const remote = remotes.get(from)
    if (message.type === 'ready') return host.resync()
    if (message.type === 'pose') {
      if (remote) {
        applyRow(remote, message.row)
        remote.kit = String(message.row.kit ?? '')
      } else welcome(from, message.row)
      return
    }
    if (!remote) return
    if (message.type === 'drop') {
      context.dropAction?.(from, message.action)
      return
    }
    const near = (x: number, z: number, reach: number) =>
      Math.hypot(remote.position.x - x, remote.position.z - z) <
      reach + REACH_SLACK
    if (message.type === 'hit' || message.type === 'wound') {
      const enemy = context
        .enemies()
        .enemies.find((enemy) => enemy.id === message.enemy)
      if (!enemy) return
      if (message.type === 'wound') {
        enemy.wound(message.hit, message.damage, `${from}:${message.shot}`)
      } else {
        enemy.isAttacked(
          message.damage,
          createDamageSource({
            attacker: remote,
            damageType: DAMAGE_TYPES.PROJECTILE,
          }),
        )
      }
    } else if (message.type === 'open') {
      const loot = context.loot()
      const chest = loot.chests.find((chest) => chest.id === message.chest)
      if (!chest || !near(chest.x, chest.z, LOOT.chest.openRadius)) return
      loot.open(chest, (content) => {
        outbox.push({ type: 'reward', to: from, source: 'chest', content })
        if (content.type === 'points') {
          context.progression().addScore(LOOT.chest.points)
        }
      })
    } else if (message.type === 'take') {
      const loot = context.loot()
      const pickup = loot.pickups.find(({ id }) => id === message.pickup)
      if (!pickup || !near(pickup.x, pickup.z, LOOT.pickup.collectRadius))
        return
      const content = { type: loot.take(pickup.id)! }
      outbox.push({ type: 'reward', to: from, source: 'pickup', content })
    } else {
      scene.apply(message)
      outbox.push({ ...message, from })
    }
  }

  function state(): WorldState {
    const world = emptyState()
    const table = <T>(
      name: keyof WorldState,
      items: readonly T[],
      id: (item: T, index: number) => number,
      row: (item: T) => Row,
    ) => {
      const rows: Record<string, Row> = {}
      items.forEach((item, index) => (rows[id(item, index)] = row(item)))
      Object.assign(world, { [name]: rows })
    }
    const enemies = context.enemies()
    const loot = context.loot()
    const progression = context.progression()
    table(
      'players',
      [player, ...others],
      (other) => (other === player ? session.id : other.id - 1),
      playerRow,
    )
    table(
      'enemies',
      enemies.enemies.filter((enemy) => enemy.alive),
      (enemy) => enemy.id,
      (enemy) => ({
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
        summonT:
          enemy instanceof MegaBoss ? round(Math.max(0, enemy.summonT)) : 0,
        wounds: enemy.wounds
          ? JSON.stringify({ ...enemy.wounds, burst: undefined })
          : '',
      }),
    )
    table(
      'orbs',
      enemies.orbs,
      (_, index) => index,
      (orb) => ({ x: round(orb.x), y: round(orb.y), z: round(orb.z) }),
    )
    table(
      'chests',
      loot.chests,
      (chest) => chest.id,
      ({ x, z, content, container, style }) => ({
        x: round(x),
        z: round(z),
        content: content.type,
        weapon: content.weaponId ?? '',
        style: style ?? 'home',
        state: container.state,
      }),
    )
    table(
      'pickups',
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
        },
      },
    })
    return world
  }

  function publish() {
    const drop = context.drop?.()
    if (drop) {
      outbox.push({
        type: 'drop',
        state: drop.mirror(),
        skipped: drop.skipped,
      })
    }
    host.publish(state(), outbox)
    outbox = []
  }

  const stops = [
    events.on(
      MISSILE_EVENTS.LAUNCHED,
      ({ target }: { target: Player['position'] }) =>
        outbox.push({ type: 'launch', x: target.x, z: target.z }),
    ),
    events.on(PROGRESSION_EVENTS.RUN_COMPLETED, () => {
      outbox.push({ type: 'end', victory: true })
      publish()
    }),
  ]

  return {
    role: 'host',
    get others() {
      return others
    },
    act(action: SceneAction) {
      outbox.push({ ...action, from: session.id })
    },
    update(dt) {
      scene.watch()
      // The run is lost once nobody stands nor can get back up.
      const progression = context.progression()
      if (
        progression.phase !== 'idle' &&
        player.out &&
        others.every((other) => other.out)
      ) {
        outbox.push({ type: 'end', victory: false })
        publish()
        context.end()
        return
      }
      timer -= dt
      if (timer > 0) return
      timer = SNAPSHOT_INTERVAL
      publish()
    },
    dispose() {
      stops.forEach((stop) => stop())
      host.dispose()
    },
  }
}
