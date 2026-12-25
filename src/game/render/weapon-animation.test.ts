import * as THREE from 'three'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { PLAYER_POSTURES } from '../core/constants.ts'
import { EventBus } from '../core/event-bus.ts'
import { Player } from '../entities/player/player.ts'
import { ASSET_IDS } from './asset-registry.ts'
import { createCharacterModelFactory } from './character-test-helper.ts'
import type { AnimatedInstance } from './weapon-animation.ts'
import type { ModelInstance } from './model-factory.ts'
import {
  WEAPON_ANIMATION_ACTIONS,
  WEAPON_ANIMATION_LOOP_STATES,
  WEAPON_ANIMATION_STATES,
  WEAPON_CLIP_PREFIX,
  WeaponAnimationPlayer,
  isWeaponLoopState,
  resolveWeaponAnimationState,
  weaponClipName,
} from './weapon-animation.ts'

const STATES = Object.values(WEAPON_ANIMATION_STATES)
const ALL_CLIP_NAMES = STATES.flatMap((state) => [`fp_${state}`, `tp_${state}`])

/** Synthetic rigged weapon instance: one animated node, one clip per name. */
function createInstance(duration = 0.5, clipNames = ALL_CLIP_NAMES) {
  const root = new THREE.Group()
  const part = new THREE.Object3D()
  part.name = 'part'
  root.add(part)
  const animations = clipNames.map(
    (name) =>
      new THREE.AnimationClip(name, duration, [
        new THREE.VectorKeyframeTrack(
          'part.position',
          [0, duration],
          [0, 0, 0, 0, 0, 1],
        ),
      ]),
  )
  return { object: root, animations }
}

function createPlayer() {
  return new Player({ id: 1, events: new EventBus() })
}

describe('weapon animation states', () => {
  it('names every clip from the state and the perspective prefix', () => {
    expect(WEAPON_CLIP_PREFIX).toEqual({
      FIRST_PERSON: 'fp',
      THIRD_PERSON: 'tp',
    })
    expect(weaponClipName('idle', { firstPerson: true })).toBe('fp_idle')
    expect(weaponClipName('reload', { firstPerson: false })).toBe('tp_reload')
    expect(() => weaponClipName('dance', { firstPerson: true })).toThrow(
      RangeError,
    )
  })

  it('loops the locomotion and stance states and plays the others once', () => {
    const looping = STATES.filter((state) => isWeaponLoopState(state))
    expect(looping.sort()).toEqual(['ads', 'crouch', 'idle', 'run', 'sprint'])
    expect([...WEAPON_ANIMATION_LOOP_STATES].sort()).toEqual(looping)
    for (const action of WEAPON_ANIMATION_ACTIONS) {
      expect(isWeaponLoopState(action)).toBe(false)
    }
    expect(isWeaponLoopState('jump')).toBe(false)
    expect(isWeaponLoopState('fall')).toBe(false)
    expect(() => isWeaponLoopState('dance')).toThrow(RangeError)
  })
})

describe('resolveWeaponAnimationState', () => {
  it('requires a player', () => {
    // @ts-expect-error: deliberately invalid input
    expect(() => resolveWeaponAnimationState(null)).toThrow(TypeError)
  })

  it('resolves idle, run and sprint on the ground', () => {
    const player = createPlayer()
    expect(resolveWeaponAnimationState(player)).toBe('idle')

    player.moving = true
    expect(resolveWeaponAnimationState(player)).toBe('run')
    expect(resolveWeaponAnimationState(player, { sprinting: true })).toBe(
      'sprint',
    )
  })

  it('resolves the crouch posture before locomotion', () => {
    const player = createPlayer()
    player.moving = true
    player.setPosture(PLAYER_POSTURES.CROUCHED)
    expect(resolveWeaponAnimationState(player, { sprinting: true })).toBe(
      'crouch',
    )
  })

  it('resolves jump while rising and fall while descending', () => {
    const player = createPlayer()
    player.grounded = false
    player.vy = 3
    expect(resolveWeaponAnimationState(player)).toBe('jump')

    player.vy = -2
    expect(resolveWeaponAnimationState(player)).toBe('fall')

    player.vy = 0
    expect(resolveWeaponAnimationState(player)).toBe('fall')
  })

  it('resolves ads before airborne and posture states', () => {
    const player = createPlayer()
    player.grounded = false
    player.vy = 4
    player.setPosture(PLAYER_POSTURES.CROUCHED)
    expect(resolveWeaponAnimationState(player, { aiming: true })).toBe('ads')
  })

  it('plays a running action over every other state', () => {
    const player = createPlayer()
    player.grounded = false
    player.vy = 4
    for (const action of WEAPON_ANIMATION_ACTIONS) {
      expect(
        resolveWeaponAnimationState(player, {
          action,
          aiming: true,
          sprinting: true,
        }),
      ).toBe(action)
    }
    expect(resolveWeaponAnimationState(player, { action: null })).toBe('jump')
  })

  it('ignores other postures as base states', () => {
    const player = createPlayer()
    player.setPosture(PLAYER_POSTURES.PRONE)
    expect(resolveWeaponAnimationState(player)).toBe('idle')
  })

  it('rejects an unknown action', () => {
    const player = createPlayer()
    expect(() =>
      resolveWeaponAnimationState(player, { action: 'dance' }),
    ).toThrow(RangeError)
  })
})

describe('WeaponAnimationPlayer', () => {
  const players: WeaponAnimationPlayer[] = []
  const instances: AnimatedInstance[] = []

  function createPlayerAnimator(
    options: { instance?: AnimatedInstance; firstPerson?: boolean } = {},
  ) {
    const instance = options.instance ?? createInstance()
    instances.push(instance)
    const player = new WeaponAnimationPlayer({
      instance,
      firstPerson: options.firstPerson ?? true,
    })
    players.push(player)
    return player
  }

  afterEach(() => {
    while (players.length > 0) players.pop()!.dispose()
    while (instances.length > 0) instances.pop()!.object.removeFromParent()
  })

  it('requires a model instance', () => {
    // @ts-expect-error: deliberately missing instance
    expect(() => new WeaponAnimationPlayer({ firstPerson: true })).toThrow(
      TypeError,
    )
    expect(
      // @ts-expect-error: deliberately invalid instance
      () => new WeaponAnimationPlayer({ instance: {}, firstPerson: true }),
    ).toThrow(TypeError)
  })

  it('plays the clip of the perspective and switches on play()', () => {
    const firstPerson = createPlayerAnimator({ firstPerson: true })
    firstPerson.play('idle')
    expect(firstPerson.isPlayingClip('fp_idle')).toBe(true)
    expect(firstPerson.currentClipName).toBe('fp_idle')
    expect(firstPerson.currentAction!.isRunning()).toBe(true)

    firstPerson.play('run')
    expect(firstPerson.isPlayingClip('fp_run')).toBe(true)
    expect(firstPerson.isPlayingClip('fp_idle')).toBe(false)

    const thirdPerson = createPlayerAnimator({ firstPerson: false })
    thirdPerson.play('idle')
    expect(thirdPerson.isPlayingClip('tp_idle')).toBe(true)
  })

  it('stays down the sights while firing', () => {
    const animator = createPlayerAnimator()
    animator.play('ads')
    animator.playAction('fire')
    expect(animator.currentClipName).toBe('fp_ads')

    // Aiming in the middle of a hip shot takes over at once.
    animator.play('idle')
    animator.playAction('fire')
    expect(animator.currentClipName).toBe('fp_fire')
    animator.play('ads')
    expect(animator.currentClipName).toBe('fp_ads')
  })

  it('does not restart a clip that is already playing', () => {
    const animator = createPlayerAnimator()
    animator.play('idle')
    const action = animator.currentAction
    animator.update(0.3)
    animator.play('idle')
    expect(animator.currentAction).toBe(action)
    expect(action!.time).toBeGreaterThan(0)
  })

  it('loops the loop states and plays the one-shot actions once', () => {
    const animator = createPlayerAnimator()
    animator.play('idle')
    expect(animator.currentAction!.loop).toBe(THREE.LoopRepeat)
    expect(animator.currentAction!.repetitions).toBe(Infinity)

    animator.playAction('reload')
    expect(animator.isPlayingClip('fp_reload')).toBe(true)
    expect(animator.currentAction!.loop).toBe(THREE.LoopOnce)
    expect(animator.currentAction!.clampWhenFinished).toBe(true)
  })

  it('returns to the base state once the action finishes', () => {
    const animator = createPlayerAnimator()
    animator.play('idle')
    animator.playAction('fire')
    expect(animator.isPlayingClip('fp_fire')).toBe(true)

    animator.update(0.1)
    expect(animator.isPlayingClip('fp_fire')).toBe(true)

    animator.update(0.6)
    expect(animator.isPlayingClip('fp_idle')).toBe(true)
    expect(animator.actionState).toBeNull()
  })

  it('keeps the base state changes made during an action', () => {
    const animator = createPlayerAnimator()
    animator.play('idle')
    animator.playAction('reload')
    animator.play('run')
    expect(animator.isPlayingClip('fp_reload')).toBe(true)

    animator.update(0.6)
    expect(animator.isPlayingClip('fp_run')).toBe(true)
  })

  it('switches to a new action while one is running', () => {
    const animator = createPlayerAnimator()
    animator.play('idle')
    animator.playAction('reload')
    animator.playAction('inspect')
    expect(animator.isPlayingClip('fp_inspect')).toBe(true)
    expect(animator.actionState).toBe('inspect')
  })

  it('rejects unknown states and actions', () => {
    const animator = createPlayerAnimator()
    expect(() => animator.play('dance')).toThrow(RangeError)
    expect(() => animator.playAction('jump')).toThrow(RangeError)
    expect(animator.currentClipName).toBeNull()
  })

  it('throws when the instance lacks the resolved clip', () => {
    const animator = createPlayerAnimator({
      instance: createInstance(0.5, ['fp_idle']),
    })
    animator.play('idle')
    expect(() => animator.play('run')).toThrow(/Unknown weapon clip: "fp_run"/)
    expect(animator.isPlayingClip('fp_idle')).toBe(true)
  })

  it('dispose() stops the clips, is idempotent and locks the player', () => {
    const animator = createPlayerAnimator()
    animator.play('idle')
    expect(animator.currentAction!.isRunning()).toBe(true)

    animator.dispose()
    animator.dispose()
    expect(animator.disposed).toBe(true)
    expect(animator.currentClipName).toBeNull()
    expect(animator.actions.size).toBe(0)
    expect(() => animator.play('idle')).toThrow(/disposed/)
    expect(() => animator.playAction('fire')).toThrow(/disposed/)
    expect(() => animator.update(0.1)).not.toThrow()
  })
})

describe('WeaponAnimationPlayer on the assault rifle asset', () => {
  let pipeline: Awaited<ReturnType<typeof createCharacterModelFactory>>
  const players: WeaponAnimationPlayer[] = []
  const instances: ModelInstance[] = []

  beforeAll(async () => {
    pipeline = await createCharacterModelFactory()
  })

  afterEach(() => {
    while (players.length > 0) players.pop()!.dispose()
    while (instances.length > 0) instances.pop()!.dispose()
  })

  afterAll(() => {
    pipeline.assetManager.dispose()
  })

  it('plays the 24 fp_/tp_ clips shipped in the glb', async () => {
    const instance = await pipeline.modelFactory.create(
      ASSET_IDS.WEAPON_ASSAULT_RIFLE,
    )
    instances.push(instance)
    expect(instance.animations).toHaveLength(24)

    const animator = new WeaponAnimationPlayer({
      instance,
      firstPerson: true,
    })
    players.push(animator)
    for (const state of STATES) {
      animator.play(state)
      expect(animator.isPlayingClip(`fp_${state}`)).toBe(true)
    }

    animator.play('idle')
    const fireClip = instance.animations.find(
      (clip: { name: string }) => clip.name === 'fp_fire',
    )
    animator.playAction('fire')
    expect(animator.isPlayingClip('fp_fire')).toBe(true)
    animator.update(fireClip!.duration + 0.1)
    expect(animator.isPlayingClip('fp_idle')).toBe(true)
  })
})
