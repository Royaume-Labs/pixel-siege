/* What the game does when something happens in the run. */
import type { GameEventName } from "@/shared/types/events"
import { clamp } from "@/shared/utils/math"
import { CORE_EVENTS, GAME_STATES } from "@/game/core/constants"
import type { Game } from "@/game/core/game"
import { KINGDOM_ARMS } from "@/game/data/kingdom-arms"
import { DEFAULT_SHOT_EFFECTS, SHOT_EFFECTS } from "@/game/data/shot-effects"
import { finishOf, finishedEffects } from "@/game/data/shot-finishes"
import { WAVES } from "@/game/data/waves"
import { zoneAt } from "@/game/world/royaume/zones"
import { WEAPONS } from "@/game/data/weapons"
import { ZOMBIES } from "@/game/data/zombies/index"
import { ACTOR_EVENTS, type ActorHitEvent, type ActorKilledEvent } from "@/game/entities/actor"
import type { Enemy } from "@/game/entities/enemy/enemy"
import { BOSS_STAGE_CHANGED, type BossStageEvent } from "@/game/entities/enemy/staged-boss"
import { PLAYER_EVENTS } from "@/game/entities/player/player-state"
import { reloadSteps } from "@/game/render/arm-clips"
import type { Shot } from "@/game/render/shot-effects-view"
import { ENEMY_EVENTS } from "@/game/systems/enemies/enemy-system"
import { INPUT_EVENTS } from "@/game/systems/input/input-system"
import { LOOT_EVENTS, type Chest } from "@/game/systems/progression/loot-system"
import { LOOT } from "@/game/data/loot"
import { PROGRESSION_EVENTS, type Storm } from "@/game/systems/progression/progression-system"
import { resolveDamageAttacker, type DamageSource } from "@/game/weapons/damage"
import { WEAPON_EVENTS } from "@/game/weapons/weapon-events"

/** Seconds the title of a new wave stays, its animation included. */
const ANNOUNCEMENT_SECONDS = 3.5

/** What the screen says as a wave starts, and as a run left in it is taken up again. */
export const waveAnnouncement = (wave: number): NonNullable<Game["announcement"]> => {
  const headline = wave >= WAVES.total ? "LE ROI VOUS ATTEND DEVANT LE CHÂTEAU" : null
  return { wave, total: WAVES.total, headline, left: ANNOUNCEMENT_SECONDS }
}

const CHEST_NOTICES: Readonly<Record<string, string>> = {
  weapon: "ARME TROUVÉE",
  ammo: "CAISSE DE MUNITIONS",
  health: "SOINS",
  shield: "BOUCLIER RECHARGÉ",
  points: "POINTS BONUS",
  maxhp: "+20 PV MAX",
  grenade: `+${LOOT.chest.grenade} GRENADES`,
  medkit: `+${LOOT.chest.medkit} KIT DE SOIN`,
}
const HURT_SHAKE = 0.35

/** Subscribes for the life of the game: the bus is cleared with it. */
export const wireRunEvents = (game: Game) => {
  // Losing the pointer lock during a run opens the pause screen, unless the
  // game let it go itself for the buttons of the second chance.
  game.events.on(INPUT_EVENTS.POINTER_LOCK_LOST, () => {
    if (game.state === GAME_STATES.PLAYING && !game.chances.offer) game.pause()
  })

  game.events.on(PLAYER_EVENTS.SHIELD_BROKEN, () => {
    game.audio?.play("shield-broken")
    game.hudTimer = 0
  })
  game.events.on(ACTOR_EVENTS.HIT, ({ actor }: ActorHitEvent) => {
    if (actor !== game.player) return

    game.hurtCount += 1
    game.hudTimer = 0
  })
  game.events.on(ACTOR_EVENTS.KILLED, ({ actor, source }: ActorKilledEvent) => {
    if (actor.type === "player") return
    if (resolveDamageAttacker(source) !== game.player) return

    // A kill is that of the weapon which made it, where it fell: a weapon drawn since is nothing.
    const enemy = actor as Enemy
    const damage = source as DamageSource | null
    const weapon = damage?.weaponId ?? ""

    if (weapon) game.events.emit(CORE_EVENTS.WEAPON_KILL, { weaponId: weapon })
    game.events.emit(CORE_EVENTS.PLAYER_KILL, {
      kind: enemy.kind,
      weapon,
      critical: damage?.critical ?? false,
      zone: zoneAt(enemy.position.x, enemy.position.z).kind,
    })
  })
  game.events.on(CORE_EVENTS.PLAYER_KILL, () => {
    game.ownKills += 1
  })
  game.events.on(ACTOR_EVENTS.HIT, ({ actor, damage }: ActorHitEvent) => {
    if (actor === game.player || actor.type === "player") return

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
    game.announcement = waveAnnouncement(wave)
    game.hudTimer = 0
  })
  // The beacon: the stations stand a moment longer, its light rises, and the thunder comes with the lightning.
  game.events.on(PROGRESSION_EVENTS.WAVE_CALLED, (storm: Storm) => {
    game.shop.called()
    game.views.stations?.use("beacon")
    game.views.storm?.play(storm)
    game.audio?.play("beacon", storm.at)
    game.hudTimer = 0
  })
  game.events.on(BOSS_STAGE_CHANGED, ({ stage }: BossStageEvent) => {
    game.notify(`LE BOSS PASSE AU PALIER ${stage + 1}`)
    game.cameraController?.addShake(HURT_SHAKE)
  })
  game.events.on(LOOT_EVENTS.CHEST_OPENED, ({ chest }: {
    chest: Chest
  }) => {
    game.notify(CHEST_NOTICES[chest.content.type] ?? "COFFRE OUVERT")
  })
  game.events.on(WEAPON_EVENTS.SWITCHED, ({ weaponId }: {
    weaponId: string | null
  }) => {
    game.views.weapon?.equip(weaponId, game.player?.weaponry.current?.attachments ?? {})
    game.hudTimer = 0
  })
  game.events.on(WEAPON_EVENTS.FIRED, ({ weaponId, attack, fx }: {
    weaponId: string
    attack?: "stab" | "slash"
    fx?: Pick<Shot, "beams" | "particles">
  }) => {
    const pump = !!KINGDOM_ARMS[weaponId]?.shells
    if (game.player) game.player.handling.shots++
    // The arms in first person play their own throw of the grenade.
    const throwing = weaponId === "grenade" && game.supplies.hand.phase

    for (const arms of throwing ? [] : game.views.arms()) {
      if (attack) arms.swing(attack)
      else arms.shoot(pump)
    }

    const row = WEAPONS.find(({ id }) => id === weaponId)
    // A thrown weapon neither flashes nor breaks what is aimed at.
    if (row?.thrown) return

    game.sound.shotReach = row?.melee?.range ?? Infinity

    if (row?.melee) return

    // The shot takes the colours of the finish the player wears, the look of the base without one.
    const base = SHOT_EFFECTS[weaponId] ?? DEFAULT_SHOT_EFFECTS
    const finish = finishOf(game.runFinish ?? "")
    const effects = finish ? finishedEffects(base, finish) : base
    const shooter = game.player
    game.views.weapon?.kick(effects.kick, game.views.weaponState.aiming, shooter?.recoilSide, shooter?.recoilUp)

    if (!fx || !shooter) return

    const cos = Math.cos(shooter.pitch)
    const aim = { x: -Math.sin(shooter.yaw) * cos, y: Math.sin(shooter.pitch), z: -Math.cos(shooter.yaw) * cos }
    game.views.shots?.fire({ effects, aim, ...fx })
    game.link?.act({
      type: "gunfire",
      weapon: weaponId,
      attachments: { ...shooter.weaponry.current?.attachments },
      aim,
      ...fx,
    })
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
  game.events.on(WEAPON_EVENTS.EXPLOSION, ({ x, y, z, radius }: Record<"x" | "y" | "z" | "radius", number>) =>
    game.link?.act({ type: "blast", x, y, z, radius }),
  )
  game.events.on(WEAPON_EVENTS.EXPLOSION, ({ x, y, z, radius }: Record<"x" | "y" | "z" | "radius", number>) => game.views.explosions?.boom(x, y, z, radius))
  game.events.on(WEAPON_EVENTS.EXPLOSION, (payload: {
    radius: number
  }) => {
    if (!game.cameraController || payload.radius <= 2.5) return

    game.cameraController.addShake(clamp(payload.radius / 7, 0.25, 1.1))
  })
}
