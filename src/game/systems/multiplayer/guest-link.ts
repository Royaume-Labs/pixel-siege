/*
 * A guest moves and shoots on its own machine, and mirrors everything the host
 * decides: enemies, waves, loot.
 */
import { MAX_HIT_SHARE } from '../../data/zombies/spawn-rules.ts'
import { KingZombie, Zombie } from '../../entities/enemy/zombies/index.ts'
import { CORE_EVENTS } from '../../core/constants.ts'
import type { DamageSource } from '../../weapons/damage.ts'
import { replicationClient } from '../../net/replication.ts'
import type { Row } from '../../net/world-delta.ts'
import { createDamageSource, DAMAGE_TYPES } from '../../weapons/damage.ts'
import { MegaBoss } from '../../entities/enemy/mega-boss.ts'
import { ENEMY_TUNING } from '../../data/enemy-behaviour-profiles.ts'
import { LOOT_CONTAINERS } from '../../data/loot-containers.ts'
import { ENEMY_EVENTS, type EnemyOrb } from '../enemies/enemy-system.ts'
import { LootContainer } from '../progression/loot-container.ts'
import type { Chest, Pickup } from '../progression/loot-system.ts'
import type { MirroredRun } from '../progression/progression-system.ts'
import type { Enemy } from '../../entities/enemy/enemy.ts'
import type { Player } from '../../entities/player/player.ts'
import type { Link, LinkContext } from './context.ts'
import type { GuestMessage, HostEvent, SceneAction } from './messages.ts'
import { applyRow, playerRow, remotePlayer } from './rows.ts'
import { createScene } from './scene.ts'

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
  const scene = createScene(context, send)
  const client = replicationClient(session, (event) =>
    receive(event as HostEvent),
  )

  context.loot().requests = {
    open: (chest) => send({ type: 'open', chest: chest.id }),
    take: (pickup) => {
      if (requested.has(pickup.id)) return
      requested.add(pickup.id)
      send({ type: 'take', pickup: pickup.id })
    },
  }
  send({ type: 'ready' })

  function receive(event: HostEvent) {
    if ('from' in event) {
      // Our own changes come back: they are already done.
      if (event.from !== session.id) scene.apply(event)
      return
    }
    if (event.type === 'drop') {
      const drop = context.drop?.()
      drop?.apply(event.state)
      if (event.skipped) drop?.skip()
    } else if (event.type === 'launch') {
      context.missile()?.launch(event.x, event.z)
    } else if (event.type === 'end') {
      over = true
      if (event.victory) context.progression().phase = 'completed'
    } else if (event.to !== session.id) {
      return
    } else if (event.type === 'restore') {
      context.restore?.(event.kit, event.blasts)
    } else if (event.type === 'reward') {
      context.loot().receive(event.source, event.content)
    } else if (event.type === 'shove') {
      player.shove(event.x, event.z, event.launch)
    } else if (
      player.isAttacked(
        event.damage,
        createDamageSource({ damageType: DAMAGE_TYPES.MELEE }),
      ) > 0
    ) {
      player.invuln = ENEMY_TUNING.playerInvulnerability
      player.hurtT = ENEMY_TUNING.playerHurtTime
      events.emit(ENEMY_EVENTS.PLAYER_HURT, { damage: event.damage })
    }
  }

  /** The host owns the death: a hit that should kill counts for trophies. */
  const killed = new Set<number>()
  function reportKill(
    enemy: { id: number; hp: number; maxHp: number; kind: string },
    hit: number,
    source: unknown,
  ) {
    // The host caps what one hit takes from a zombie.
    const damage = Math.min(hit, enemy.maxHp * MAX_HIT_SHARE)
    const weaponId = (source as DamageSource | null)?.weaponId
    if (!weaponId || damage < enemy.hp || killed.has(enemy.id)) return
    killed.add(enemy.id)
    events.emit(CORE_EVENTS.WEAPON_KILL, { weaponId })
    events.emit(CORE_EVENTS.ZOMBIE_KILLED, {
      kind: enemy.kind,
      wave: context.progression().wave || 1,
    })
  }

  /** Damage dealt here is reported: the host owns the health of enemies. */
  function adopt(id: number, row: Row) {
    const enemy = context
      .enemies()
      .adopt(
        id,
        row.kind as string,
        { x: Number(row.x), y: Number(row.y), z: Number(row.z) },
        context.progression().wave || 1,
      )
    events.emit(CORE_EVENTS.ZOMBIE_SEEN, {
      kind: enemy.kind,
      wave: context.progression().wave || 1,
    })
    enemy.isAttacked = (damage, source) => {
      if (damage > 0) send({ type: 'hit', enemy: id, damage })
      reportKill(enemy, damage, source)
      return damage
    }
    enemy.wound = (hit, damage, source) => {
      if (source !== lastShot) shot++
      lastShot = source
      send({ type: 'wound', enemy: id, hit, damage, shot })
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
      } else {
        context.enemies().release(enemy)
        enemies.delete(id)
      }
    }
    for (const [key, row] of Object.entries(rows)) {
      const enemy = enemies.get(Number(key)) ?? adopt(Number(key), row)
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
        content: {
          type: row.content as string,
          weaponId: (row.weapon as string) || undefined,
        },
        style: row.style as Chest['style'],
        container: new LootContainer(LOOT_CONTAINERS.chest),
      }
      chest.container.state = row.state as LootContainer['state']
      loot.chests.push(chest)
    }
    loot.pickups.length = 0
    for (const [key, row] of Object.entries(pickups)) {
      loot.pickups.push({
        id: Number(key),
        kind: row.kind,
        x: row.x,
        y: row.y,
        z: row.z,
      } as Pickup)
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
      if (remote) applyRow(remote, row)
      else remotes.set(id, remotePlayer(id, row))
    }
    others = [...remotes.values()]
  }

  function mirror() {
    const run = client.state.run[0]
    if (!run) return
    mirrorEnemies(client.state.enemies)
    const orbs = context.enemies().orbs
    orbs.length = 0
    orbs.push(...(Object.values(client.state.orbs) as unknown as EnemyOrb[]))
    mirrorLoot()
    mirrorPlayers()
    context.enemies().kills = Number(run.kills)
    context.progression().mirror(run as unknown as MirroredRun)
  }

  return {
    role: 'guest',
    get others() {
      return others
    },
    ask(action: 'stand' | 'jump' | 'skip') {
      send({ type: 'drop', action })
    },
    act(action: SceneAction) {
      send(action)
    },
    update(dt) {
      scene.watch()
      mirror()
      if (over) {
        context.end()
        return
      }
      timer -= dt
      if (timer > 0) return
      timer = POSE_INTERVAL
      send({ type: 'pose', row: playerRow(player) })
    },
    dispose() {
      client.dispose()
    },
  }
}
