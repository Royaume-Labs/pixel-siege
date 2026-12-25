import { ASSET_IDS } from './asset-registry.ts'
import * as THREE from 'three'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { PLAYER_POSTURES, PLAYER_VIEWS } from '../core/constants.ts'
import { EventBus } from '../core/event-bus.ts'
import { Player } from '../entities/player/player.ts'
import { CHARACTER_FPS_BACKWARD_OFFSET } from './character-view.ts'
import { createCharacterModelFactory } from './character-test-helper.ts'
import { PlayerWeaponView } from './weapon-view.ts'

describe('PlayerWeaponView', () => {
  let pipeline: Awaited<ReturnType<typeof createCharacterModelFactory>>
  const views: PlayerWeaponView[] = []

  beforeAll(async () => {
    pipeline = await createCharacterModelFactory()
  })

  afterEach(() => {
    while (views.length > 0) views.pop()!.dispose()
  })

  afterAll(() => {
    pipeline.assetManager.dispose()
  })

  function createView(options = {}) {
    const view = new PlayerWeaponView({
      modelFactory: pipeline.modelFactory,
      ...options,
    })
    views.push(view)
    return view
  }

  function createPlayer() {
    const player = new Player({ id: 1, events: new EventBus() })
    player.setViewMode(PLAYER_VIEWS.FIRST_PERSON)
    return player
  }

  it('requires a model factory', () => {
    expect(() => new PlayerWeaponView()).toThrow(TypeError)
    // @ts-expect-error: deliberately invalid factory
    expect(() => new PlayerWeaponView({ modelFactory: {} })).toThrow(TypeError)
  })

  it('hangs the third person arms from the shoulders of the body', async () => {
    const view = createView()
    await view.load()
    const player = createPlayer()
    player.setViewMode(PLAYER_VIEWS.THIRD_PERSON)
    const body = new THREE.Group()
    const joints = ['arm_upper_left', 'arm_upper_right'].map((name, side) => {
      const joint = new THREE.Object3D()
      joint.name = name
      joint.position.set(side ? 0.2 : -0.2, 0.8, 0.5)
      body.add(joint)
      return joint
    })
    body.updateMatrixWorld(true)

    view.update(1 / 60, player, {}, null, body)

    const arms = view.thirdPerson!.root
    arms.updateMatrixWorld(true)
    const middle = (nodes: THREE.Object3D[]) =>
      nodes[0]!
        .getWorldPosition(new THREE.Vector3())
        .add(nodes[1]!.getWorldPosition(new THREE.Vector3()))
        .multiplyScalar(0.5)
    const own = joints.map(({ name }) => arms.getObjectByName(name)!)
    expect(middle(own).distanceTo(middle(joints))).toBeLessThan(1e-6)
  })

  it('loads both representations from the rigged weapon glb', async () => {
    const view = createView()
    expect(view.loaded).toBe(false)
    const pending = view.load()
    expect(view.load()).toBe(pending)

    await pending
    expect(view.loaded).toBe(true)
    expect(view.group.children).toHaveLength(2)
    expect(view.firstPerson!.firstPerson).toBe(true)
    expect(view.thirdPerson!.firstPerson).toBe(false)
    expect(view.firstPerson!.clips.size).toBe(24)
    expect(view.thirdPerson!.clips.size).toBe(24)
    expect(view.firstPerson!.clips.has('fp_idle')).toBe(true)
    expect(view.thirdPerson!.clips.has('tp_idle')).toBe(true)
  })

  it('enlarges a thrown item in first person only', async () => {
    const view = createView({ modelId: ASSET_IDS.WEAPON_SHURIKEN })
    await view.load()
    const holderScale = (root: THREE.Object3D) =>
      root.getObjectByName('shuriken-weapon')!.parent!.scale.x
    expect(holderScale(view.firstPerson!.root)).toBe(1.35)
    expect(holderScale(view.thirdPerson!.root)).toBe(1)
  })

  it('only shows the representation of the active view and anchors it', async () => {
    const view = createView()
    await view.load()
    const player = createPlayer()
    player.position = { x: 1, y: 0, z: -2 }
    player.yaw = 0.5

    const camera = new THREE.PerspectiveCamera()
    camera.position.set(1, 1.64, -2)
    camera.rotation.set(0.7, player.yaw, 0, 'YXZ')

    view.update(0.016, player, {}, camera)
    expect(view.firstPerson!.root.visible).toBe(true)
    expect(view.thirdPerson!.root.visible).toBe(false)
    // The arms keep their place in camera space, looking up included.
    view.group.updateMatrixWorld(true)
    expect(view.anchor.quaternion.angleTo(camera.quaternion)).toBeCloseTo(0, 6)
    expect(view.firstPerson!.root.position.toArray()).toEqual([
      0,
      -1.64,
      CHARACTER_FPS_BACKWARD_OFFSET,
    ])
    expect(view.thirdPerson!.root.position.x).toBeCloseTo(player.position.x, 6)
    expect(view.thirdPerson!.root.rotation.y).toBeCloseTo(player.yaw, 6)

    player.setViewMode(PLAYER_VIEWS.THIRD_PERSON)
    view.update(0.016, player)
    expect(view.firstPerson!.root.visible).toBe(false)
    expect(view.thirdPerson!.root.visible).toBe(true)
  })

  it('drives both representations from the resolved player state', async () => {
    const view = createView()
    await view.load()
    const player = createPlayer()

    view.update(0.016, player)
    expect(view.state).toBe('idle')
    expect(view.firstPerson!.isPlayingClip('fp_idle')).toBe(true)
    expect(view.thirdPerson!.isPlayingClip('tp_idle')).toBe(true)

    player.moving = true
    view.update(0.016, player)
    expect(view.state).toBe('run')
    expect(view.firstPerson!.isPlayingClip('fp_run')).toBe(true)
    expect(view.thirdPerson!.isPlayingClip('tp_run')).toBe(true)

    view.update(0.016, player, { sprinting: true })
    expect(view.state).toBe('sprint')

    view.update(0.016, player, { aiming: true })
    expect(view.state).toBe('ads')

    player.setPosture(PLAYER_POSTURES.CROUCHED)
    view.update(0.016, player)
    expect(view.state).toBe('crouch')

    player.grounded = false
    player.vy = 2
    view.update(0.016, player)
    expect(view.state).toBe('jump')

    player.vy = -2
    view.update(0.016, player)
    expect(view.state).toBe('fall')
  })

  it('plays one-shot actions on both representations', async () => {
    const view = createView()
    await view.load()
    const player = createPlayer()
    view.update(0.016, player)

    view.playAction('reload')
    expect(view.firstPerson!.isPlayingClip('fp_reload')).toBe(true)
    expect(view.thirdPerson!.isPlayingClip('tp_reload')).toBe(true)

    view.playAction('unequip')
    expect(view.firstPerson!.isPlayingClip('fp_unequip')).toBe(true)
    expect(view.thirdPerson!.isPlayingClip('tp_unequip')).toBe(true)
  })

  it('ignores updates and actions until loaded', () => {
    const view = createView()
    expect(() => view.playAction('fire')).not.toThrow()
    expect(() => view.update(0.016, createPlayer())).not.toThrow()
    expect(view.state).toBeNull()
  })

  it('discards a load that finishes after dispose()', async () => {
    const view = createView()
    const pending = view.load()
    view.dispose()
    await pending
    expect(view.loaded).toBe(false)
    expect(view.firstPerson).toBeNull()
  })

  it('dispose() releases both instances, detaches the group and locks the view', async () => {
    const view = createView()
    await view.load()
    const fpsInstance = view.firstPerson!.instance
    const tpsInstance = view.thirdPerson!.instance
    const parent = new THREE.Group()
    parent.add(view.group)

    view.dispose()
    view.dispose()
    expect(view.disposed).toBe(true)
    expect(view.loaded).toBe(false)
    expect(fpsInstance.disposed).toBe(true)
    expect(tpsInstance.disposed).toBe(true)
    expect(view.group.parent).toBeNull()
    expect(() => view.update(0.016, createPlayer())).toThrow(/disposed/)
    expect(() => view.playAction('fire')).toThrow(/disposed/)
    expect(() => view.load()).toThrow(/disposed/)
  })
})
