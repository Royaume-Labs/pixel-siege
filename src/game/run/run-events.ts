/* What the game does when something happens in the run. */
import type { GameEventName } from "@/shared/types/events"
import { clamp } from "@/shared/utils/math"
import { CORE_EVENTS, GAME_STATES } from "@/game/core/constants"
import { killBy, reportPlayerKill } from "@/game/core/player-kill"
import type { Game } from "@/game/core/game"
import { isKingWave } from "@/game/data/boss"
import { KINGDOM_ARMS } from "@/game/data/kingdom-arms"
import { DEFAULT_SHOT_EFFECTS, SHOT_EFFECTS } from "@/game/data/shot-effects"
import { finishOf, finishedEffects } from "@/game/data/shot-finishes"
import { WAVES } from "@/game/data/waves"
import { GRENADE_ID, weaponOf } from "@/game/data/weapons"
import { ZOMBIES } from "@/game/data/zombies/index"
import { ACTOR_EVENTS, type ActorHitEvent, type ActorKilledEvent } from "@/game/entities/actor"
import { Enemy } from "@/game/entities/enemy/enemy"
import { BOSS_STAGE_CHANGED, type BossStageEvent } from "@/game/entities/enemy/staged-boss"
import { PLAYER_EVENTS } from "@/game/entities/player/player-state"
import { reloadSteps } from "@/game/render/arm-clips"
import type { Shot } from "@/game/render/shot-effects-view"
import { ENEMY_EVENTS } from "@/game/systems/enemies/enemy-system"
import { INPUT_EVENTS } from "@/game/systems/input/input-system"
import { LOOT_EVENTS, type Chest } from "@/game/systems/progression/loot-system"
import { LOOT } from "@/game/data/loot"
import { PROGRESSION_EVENTS, type Storm } from "@/game/systems/progression/progression-system"
import { resolveDamageAttacker } from "@/game/weapons/damage"
import { aimVector } from "@/game/weapons/capabilities/deliveries"
import { WEAPON_EVENTS } from "@/game/weapons/weapon-events"

/** Seconds the title of a new wave stays, its animation included. */
const ANNOUNCEMENT_SECONDS = 3.5

/** What the screen says as a wave starts, and as a run left in it is taken up again. */
export const waveAnnouncement = (wave: number): NonNullable<Game["announcement"]> => {
  // The king sleeps on his throne, in the nave of the castle: as the bestiary says of him.
  const headline = isKingWave(wave) ? "LE ROI VOUS ATTEND SUR SON TRÔNE" : null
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

/** How hard the camera shakes, as a share of its amplitude: a blow that lands, a boss who changes stage, and a blast, by its reach over `blastUnder` and up to `blastMost`. */
const SHAKE = Object.freeze({ hurt: 0.35, blastUnder: 2.5, blastReach: 7, blastLeast: 0.25, blastMost: 1.1 })

/** Subscribes for the life of the game: the bus is cleared with it. */
export const wireRunEvents = (game: Game) => {
  // Losing the pointer lock during a run opens the pause screen, unless the
  // game let it go itself for the buttons of the second chance.
  game.events.on(INPUT_EVENTS.POINTER_LOCK_LOST, () => {
    if (game.state === GAME_STATES.PLAYING && !game.chances.offer) game.pause()
  })

  game.events.on(PLAYER_EVENTS.SHIELD_BROKEN, () => {
    game.audio?.play("shield-broken")
    game.republishNow()
  })
  game.events.on(ACTOR_EVENTS.HIT, ({ actor }: ActorHitEvent) => {
    if (actor !== game.player) return

    game.hurtCount += 1
    game.republishNow()
  })
  game.events.on(ACTOR_EVENTS.KILLED, ({ actor, source }: ActorKilledEvent) => {
    if (!(actor instanceof Enemy) || resolveDamageAttacker(source) !== game.player) return

    reportPlayerKill(game.events, killBy(actor, source, game.world))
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
    game.cameraController?.addShake(SHAKE.hurt)
    game.republishNow()
  })
  // The screens that follow read the last HUD publication. Behind a menu, the vote waits for the run to show it.
  game.events.on(PROGRESSION_EVENTS.WAVE_CLEARED, () => {
    game.publishHud()
    if (game.state === GAME_STATES.PLAYING) game.openMods()
  })
  game.events.on(PROGRESSION_EVENTS.RUN_COMPLETED, () => {
    game.publishHud()
    game.endRun()
  })
  game.events.on(PROGRESSION_EVENTS.WAVE_STARTED, ({ wave }: {
    wave: number
  }) => {
    game.announcement = waveAnnouncement(wave)
    game.republishNow()
  })
  // The beacon: the stations stand a moment longer, its light rises, and the thunder comes with the lightning.
  game.events.on(PROGRESSION_EVENTS.WAVE_CALLED, (storm: Storm) => {
    game.shop.called()
    game.views.stations?.use("beacon")
    game.views.storm?.play(storm)
    game.audio?.play("beacon", storm.at)
    game.republishNow()
  })
  game.events.on(BOSS_STAGE_CHANGED, ({ stage }: BossStageEvent) => {
    game.notify(`LE BOSS PASSE AU PALIER ${stage + 1}`)
    game.cameraController?.addShake(SHAKE.hurt)
  })
  game.events.on(LOOT_EVENTS.CHEST_OPENED, ({ chest }: {
    chest: Chest
  }) => {
    game.notify(CHEST_NOTICES[chest.content.type] ?? "COFFRE OUVERT")
  })
  wireWeaponEvents(game)
}

/** What the weapons in hand make the run do: the arms follow them, the shot is told to the others and to the panes, and a blast is felt. */
const wireWeaponEvents = (game: Game) => {
  game.events.on(WEAPON_EVENTS.SWITCHED, ({ weaponId }: {
    weaponId: string | null
  }) => {
    game.views.weapon?.equip(weaponId, game.player?.weaponry.current?.attachments ?? {})
    game.republishNow()
  })
  game.events.on(WEAPON_EVENTS.FIRED, ({ weaponId, attack, fx }: {
    weaponId: string
    attack?: "stab" | "slash"
    fx?: Pick<Shot, "beams" | "particles">
  }) => {
    const pump = !!KINGDOM_ARMS[weaponId]?.shells
    const shooter = game.player
    if (shooter) shooter.handling.shots++
    // The arms in first person play their own throw of the grenade.
    const throwing = weaponId === GRENADE_ID && game.supplies.hand.phase

    for (const arms of throwing ? [] : game.views.arms()) {
      if (attack) arms.swing(attack)
      else arms.shoot(pump)
    }

    // A thrown weapon neither flashes nor breaks what is aimed at; a blade has no shot to show.
    if (weaponOf(weaponId)?.thrown || weaponOf(weaponId)?.melee) return

    // The shot takes the colours of the finish the player wears, the look of the base without one.
    const base = SHOT_EFFECTS[weaponId] ?? DEFAULT_SHOT_EFFECTS
    const finish = finishOf(game.runFinish ?? "")
    const effects = finish ? finishedEffects(base, finish) : base
    game.views.weapon?.kick(effects.kick, game.views.weaponState.aiming, shooter?.recoilSide, shooter?.recoilUp)

    if (!fx || !shooter) return

    // Its own vector: the views keep where the shot went.
    const aim = aimVector(shooter.yaw, shooter.pitch, { x: 0, y: 0, z: -1 })
    game.views.shots?.fire({ effects, aim, ...fx })
    // Alone or hosting, the shot breaks the pane it meets; the shot of a guest is decided by the host, told by its gunfire.
    if (game.link?.role !== "guest") game.fixtures?.shoot(fx.beams)
    // The targets of the shooting range are each player's own: every shot of the local player goes at them.
    for (const beam of fx.beams) game.views.rangeShot(beam.from, beam.to)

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
    const player = game.player
    const weapon = player?.weaponry.current

    if (!player || !weapon) return

    const rounds = KINGDOM_ARMS[weaponId]?.shells ? weapon.magSize - weapon.mag : null
    player.handling.reloads++
    player.handling.reloadSeconds = duration

    for (const arms of game.views.arms()) {
      arms.act(reloadSteps(duration, rounds))
    }
  })
  game.events.on(WEAPON_EVENTS.EXPLOSION, ({ x, y, z, radius }: Record<"x" | "y" | "z" | "radius", number>) => {
    game.link?.act({ type: "blast", x, y, z, radius })
    game.views.explosions?.boom(x, y, z, radius)
    if (game.cameraController && radius > SHAKE.blastUnder) game.cameraController.addShake(clamp(radius / SHAKE.blastReach, SHAKE.blastLeast, SHAKE.blastMost))
  })
}
