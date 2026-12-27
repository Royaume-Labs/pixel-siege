/* What the game does when something happens in the run. */
import type { GameEventName } from '../../shared/types/events.ts'
import { clamp } from '../../shared/utils/math.ts'
import { CORE_EVENTS, GAME_STATES } from '../core/constants.ts'
import type { Game } from '../core/game.ts'
import { KINGDOM_ARMS } from '../data/kingdom-arms.ts'
import { DEFAULT_SHOT_EFFECTS, SHOT_EFFECTS } from '../data/shot-effects.ts'
import { WAVES } from '../data/waves.ts'
import { WEAPONS } from '../data/weapons.ts'
import { ZOMBIES } from '../data/zombies/index.ts'
import { ACTOR_EVENTS, type ActorHitEvent, type ActorKilledEvent } from '../entities/actor.ts'
import type { Enemy } from '../entities/enemy/enemy.ts'
import { BOSS_STAGE_CHANGED, type BossStageEvent } from '../entities/enemy/staged-boss.ts'
import { PLAYER_EVENTS } from '../entities/player/player-state.ts'
import { reloadSteps } from '../render/arm-clips.ts'
import type { Shot } from '../render/shot-effects-view.ts'
import { ENEMY_EVENTS } from '../systems/enemies/enemy-system.ts'
import { INPUT_EVENTS } from '../systems/input/input-system.ts'
import { LOOT_EVENTS, type Chest } from '../systems/progression/loot-system.ts'
import { PROGRESSION_EVENTS } from '../systems/progression/progression-system.ts'
import { resolveDamageAttacker, type DamageSource } from '../weapons/damage.ts'
import { WEAPON_EVENTS } from '../weapons/weapon-events.ts'
import { reviveForWave } from './revival.ts'

/** Seconds the title of a new wave stays, its animation included. */
const ANNOUNCEMENT_SECONDS = 3.5
const CHEST_NOTICES: Readonly<Record<string, string>> = {
  weapon: 'ARME TROUVÉE',
  ammo: 'CAISSE DE MUNITIONS',
  health: 'SOINS',
  shield: 'BOUCLIER RECHARGÉ',
  points: 'POINTS BONUS',
  maxhp: '+20 PV MAX',
}
const HURT_SHAKE = 0.35

/** Subscribes for the life of the game: the bus is cleared with it. */
export function wireRunEvents(game: Game) {
  // Losing the pointer lock during a run opens the pause screen.
  game.events.on(INPUT_EVENTS.POINTER_LOCK_LOST, () => {
    if (game.state === GAME_STATES.PLAYING) game.pause()
  })

  game.events.on(PLAYER_EVENTS.SHIELD_BROKEN, () => {
    game.audio?.play('shield-broken')
    game.hudTimer = 0
  })
  game.events.on(ACTOR_EVENTS.HIT, ({ actor }: ActorHitEvent) => {
    if (actor !== game.player) return

    game.hurtCount += 1
    game.hudTimer = 0
  })
  game.events.on(ACTOR_EVENTS.KILLED, ({ actor, source }: ActorKilledEvent) => {
    if (actor.type === 'player') return
    if (resolveDamageAttacker(source) !== game.player) return

    const weaponId = (source as DamageSource | null)?.weaponId
    if (weaponId) game.events.emit(CORE_EVENTS.WEAPON_KILL, { weaponId })
    // The actor is no player here: it is one of the enemies.
    game.events.emit(CORE_EVENTS.PLAYER_KILL, { kind: (actor as Enemy).kind })
  })
  game.events.on(CORE_EVENTS.PLAYER_KILL, () => {
    game.ownKills += 1
  })
  game.events.on(ACTOR_EVENTS.HIT, ({ actor, damage }: ActorHitEvent) => {
    if (actor === game.player || actor.type === 'player') return

    const { x, y, z } = actor.position
    game.views.damageNumbers?.show(x, y + actor.height, z, damage)
  })
  const report = (event: GameEventName, enemy: { kind: string }) => {
    if (!Object.hasOwn(ZOMBIES, enemy.kind)) return

    const wave = game.progression?.wave || 1
    game.events.emit(event, { kind: enemy.kind, wave })
  }
  // A zombie is "seen" by the player, not by the run: `run/discoveries.ts` says it.
  game.events.on(ENEMY_EVENTS.KILLED, ({ enemy }: { enemy: Enemy }) => report(CORE_EVENTS.ZOMBIE_KILLED, enemy))
  game.events.on(ENEMY_EVENTS.PLAYER_HURT, () => {
    game.cameraController?.addShake(HURT_SHAKE)
    game.hudTimer = 0
  })
  // The screens that follow read the last HUD publication.
  game.events.on(PROGRESSION_EVENTS.WAVE_CLEARED, () => {
    game.publishHud()
    if (game.state === GAME_STATES.PLAYING) game.openMods()
    else game.pendingMods = true
  })
  game.events.on(PROGRESSION_EVENTS.RUN_COMPLETED, () => {
    game.publishHud()
    game.endRun()
  })
  game.events.on(PROGRESSION_EVENTS.WAVE_STARTED, ({ wave }: {
    wave: number
  }) => {
    reviveForWave(game)
    const headline = wave >= WAVES.total ? 'LE ROI VOUS ATTEND DEVANT LE CHÂTEAU' : null
    game.announcement = { wave, total: WAVES.total, headline, left: ANNOUNCEMENT_SECONDS }
    game.hudTimer = 0
  })
  game.events.on(BOSS_STAGE_CHANGED, ({ stage }: BossStageEvent) => {
    game.notify(`LE BOSS PASSE AU PALIER ${stage + 1}`)
    game.cameraController?.addShake(HURT_SHAKE)
  })
  game.events.on(LOOT_EVENTS.CHEST_OPENED, ({ chest }: {
    chest: Chest
  }) => {
    game.notify(CHEST_NOTICES[chest.content.type] ?? 'COFFRE OUVERT')
  })
  game.events.on(WEAPON_EVENTS.SWITCHED, ({ weaponId }: {
    weaponId: string | null
  }) => {
    game.views.weapon?.equip(weaponId)
    game.hudTimer = 0
  })
  game.events.on(WEAPON_EVENTS.FIRED, ({ weaponId, attack, fx }: {
    weaponId: string
    attack?: 'stab' | 'slash'
    fx?: Pick<Shot, 'beams' | 'particles'>
  }) => {
    const pump = !!KINGDOM_ARMS[weaponId]?.shells
    if (game.player) game.player.handling.shots++
    // The arms in first person play their own throw of the grenade.
    const throwing = weaponId === 'grenade' && game.supplies.hand.phase

    for (const arms of throwing ? [] : game.views.arms()) {
      if (attack) arms.swing(attack)
      else arms.shoot(pump)
    }

    const row = WEAPONS.find(({ id }) => id === weaponId)
    // A thrown weapon neither flashes nor breaks what is aimed at.
    if (row?.thrown) return

    game.sound.shotReach = row?.melee?.range ?? Infinity

    if (row?.melee) return

    const effects = SHOT_EFFECTS[weaponId] ?? DEFAULT_SHOT_EFFECTS
    const shooter = game.player
    game.views.weapon?.kick(effects.kick, game.views.weaponState.aiming, shooter?.recoilSide, shooter?.recoilUp)

    if (!fx || !shooter) return

    const cos = Math.cos(shooter.pitch)
    const aim = { x: -Math.sin(shooter.yaw) * cos, y: Math.sin(shooter.pitch), z: -Math.cos(shooter.yaw) * cos }
    game.views.shots?.fire({ effects, aim, ...fx })
    game.link?.act({ type: 'gunfire', weapon: weaponId, aim, ...fx })
  })
  game.events.on(WEAPON_EVENTS.RELOAD_STARTED, ({ weaponId, duration }: {
    weaponId: string
    duration: number
  }) => {
    const weapon = game.player?.weaponry.current

    if (!weapon) return

    const rounds = KINGDOM_ARMS[weaponId]?.shells ? weapon.magSize - weapon.mag : null
    game.player!.handling.reloads++
    game.player!.handling.reloadSeconds = duration

    for (const arms of game.views.arms()) {
      arms.act(reloadSteps(duration, rounds))
    }
  })
  game.events.on(WEAPON_EVENTS.EXPLOSION, ({ x, y, z, radius }: Record<'x' | 'y' | 'z' | 'radius', number>) =>
    game.link?.act({ type: 'blast', x, y, z, radius }),
  )
  game.events.on(WEAPON_EVENTS.EXPLOSION, ({ x, y, z, radius }: Record<'x' | 'y' | 'z' | 'radius', number>) => game.views.explosions?.boom(x, y, z, radius))
  game.events.on(WEAPON_EVENTS.EXPLOSION, (payload: {
    radius: number
  }) => {
    if (!game.cameraController || payload.radius <= 2.5) return

    game.cameraController.addShake(clamp(payload.radius / 7, 0.25, 1.1))
  })
}
