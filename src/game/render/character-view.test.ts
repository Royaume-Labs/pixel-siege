import * as THREE from 'three'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { PLAYER_POSTURES, PLAYER_VIEWS } from '../core/constants.ts'
import { EventBus } from '../core/event-bus.ts'
import { Player } from '../entities/player/player.ts'
import { CameraController } from '../systems/camera/camera-controller.ts'
import { HAIR_DYE_TEXTURES } from './asset-registry.ts'
import { CameraManager } from './camera-manager.ts'
import { CHARACTER_REGIONS } from './character-rig.ts'
import {
  CHARACTER_FPS_BACKWARD_OFFSET,
  PlayerCharacterView,
  selectCharacterClip,
} from './character-view.ts'
import { createCharacterModelFactory } from './character-test-helper.ts'
import type { PlayerPosture } from '../entities/player/player.ts'
import type { DoorBreach } from '../components/player/player-movement.ts'

let pipeline: Awaited<ReturnType<typeof createCharacterModelFactory>>
const views: PlayerCharacterView[] = []

beforeAll(async () => {
  pipeline = await createCharacterModelFactory()
})

afterEach(() => {
  while (views.length > 0) views.pop()!.dispose()
})

afterAll(() => {
  pipeline.assetManager.dispose()
})

function createPlayer() {
  const player = new Player({ id: 1, events: new EventBus() })
  // These render tests use the character model forward axis (-Z) as reference.
  player.yaw = 0
  return player
}

async function createView(player: Player, { withCamera = false } = {}) {
  const view = new PlayerCharacterView({ modelFactory: pipeline.modelFactory })
  views.push(view)
  await view.load()
  const cameraManager = withCamera ? new CameraManager() : null
  if (cameraManager) cameraManager.resize(16, 9)
  const controller = withCamera
    ? new CameraController({ player, cameraManager })
    : null
  return { view, cameraManager, controller }
}

/**
 * Cast one ray per screen sample through the visible region meshes of a rig
 * and report the region hit at each NDC coordinate along with the hit
 * distance. Mirrors what the camera sees, including the current bone pose.
 */
function castScreen(
  view: PlayerCharacterView,
  camera: THREE.Camera,
  { samples = 41 } = {},
) {
  view.group.updateMatrixWorld(true)
  camera.updateMatrixWorld(true)

  const entries = []
  for (const rig of [view.firstPerson, view.thirdPerson]) {
    if (!rig!.root.visible) continue
    for (const region of Object.values(CHARACTER_REGIONS)) {
      for (const mesh of rig!.getRegionMeshes(region) as THREE.SkinnedMesh[]) {
        if (!mesh.visible) continue
        mesh.skeleton.update()
        entries.push({ mesh, region })
      }
    }
  }

  const raycaster = new THREE.Raycaster()
  const hits = []
  for (let i = 0; i < samples; i += 1) {
    for (let j = 0; j < samples; j += 1) {
      const x = ((i + 0.5) / samples) * 2 - 1
      const y = ((j + 0.5) / samples) * 2 - 1
      raycaster.setFromCamera(new THREE.Vector2(x, y), camera)
      const intersections = raycaster.intersectObjects(
        entries.map((entry) => entry.mesh),
        false,
      )
      if (intersections.length === 0) continue
      const entry = entries.find(
        (candidate) => candidate.mesh === intersections[0].object,
      )
      hits.push({
        region: entry!.region,
        x,
        y,
        distance: intersections[0].distance,
      })
    }
  }
  return hits
}

function regionsOf(hits: { region: string }[]) {
  return new Set(hits.map((hit) => hit.region))
}

describe('PlayerCharacterView', () => {
  it('loads two independent rigs from the shared character-base asset', async () => {
    const player = createPlayer()
    const view = new PlayerCharacterView({
      modelFactory: pipeline.modelFactory,
    })
    views.push(view)

    expect(view.loaded).toBe(false)
    await view.load()
    await view.load()

    expect(view.loaded).toBe(true)
    expect(view.group.name).toBe('player-character')
    expect(view.group.children).toHaveLength(2)
    expect(view.firstPerson).not.toBe(view.thirdPerson)
    expect(view.firstPerson!.root).not.toBe(view.thirdPerson!.root)
    expect(view.firstPerson!.bones.size).toBe(78)
    expect(view.thirdPerson!.bones.size).toBe(78)
    expect(player.viewMode).toBe(PLAYER_VIEWS.THIRD_PERSON)
  })

  it('keeps FPS and TPS representations synchronised with the player state', async () => {
    const player = createPlayer()
    player.position = { x: 2, y: 0.5, z: -3 }
    player.yaw = 0.7
    const { view } = await createView(player)

    view.update(0.016, player)

    expect(view.firstPerson!.root.visible).toBe(false)
    expect(view.thirdPerson!.root.visible).toBe(true)
    expect(view.thirdPerson!.root.position.x).toBeCloseTo(2)
    expect(view.thirdPerson!.root.position.y).toBeCloseTo(0.5)
    expect(view.thirdPerson!.root.position.z).toBeCloseTo(-3)
    expect(view.thirdPerson!.root.rotation.y).toBeCloseTo(0.7)
    for (const region of Object.values(CHARACTER_REGIONS)) {
      expect(view.thirdPerson!.isRegionVisible(region)).toBe(true)
    }

    player.toggleView()
    player.moving = true
    player.walkPhase = Math.PI / 2
    view.update(0.016, player)

    const forwardX = -Math.sin(0.7)
    const forwardZ = -Math.cos(0.7)
    expect(view.firstPerson!.root.visible).toBe(true)
    expect(view.thirdPerson!.root.visible).toBe(false)
    expect(view.firstPerson!.root.position.x).toBeCloseTo(
      2 - forwardX * CHARACTER_FPS_BACKWARD_OFFSET,
    )
    expect(view.firstPerson!.root.position.y).toBeCloseTo(0.5)
    expect(view.firstPerson!.root.position.z).toBeCloseTo(
      -3 - forwardZ * CHARACTER_FPS_BACKWARD_OFFSET,
    )
    expect(view.firstPerson!.root.rotation.y).toBeCloseTo(0.7)
    expect(view.firstPerson!.isRegionVisible(CHARACTER_REGIONS.HEAD)).toBe(
      false,
    )
    for (const region of [
      CHARACTER_REGIONS.TORSO,
      CHARACTER_REGIONS.ARMS,
      CHARACTER_REGIONS.HANDS,
      CHARACTER_REGIONS.LEGS,
      CHARACTER_REGIONS.FEET,
    ]) {
      expect(view.firstPerson!.isRegionVisible(region)).toBe(true)
    }

    expect(view.firstPerson!.getBone('leg_upper_left')!.rotation.x).not.toBe(0)
    expect(view.thirdPerson!.activeAction!.getClip().name).toBe(
      selectCharacterClip(player).name,
    )
  })

  it('hides the first-person body while lying down', async () => {
    const player = createPlayer()
    player.setViewMode(PLAYER_VIEWS.FIRST_PERSON)
    const { view } = await createView(player)
    player.posture = PLAYER_POSTURES.PRONE
    view.update(0.05, player)
    expect(view.firstPerson!.root.visible).toBe(false)
    player.posture = PLAYER_POSTURES.STANDING
    view.update(0.05, player)
    expect(view.firstPerson!.root.visible).toBe(true)
  })

  it('shows only the legs of the first-person body in an evade', async () => {
    const player = createPlayer()
    player.setViewMode(PLAYER_VIEWS.FIRST_PERSON)
    const { view } = await createView(player)
    const chest = () => view.firstPerson!.getBone('spine')!.scale.x
    player.movement.startEvade('slide', 0, -1)
    player.movement.evade!.time = 0.3
    view.update(0.05, player)
    expect(view.firstPerson!.root.visible).toBe(true)
    expect(chest()).toBe(0)
    player.movement.evade = null
    view.update(0.05, player)
    expect(chest()).toBe(1)
  })

  it('plays the sprint and the door charge clips', async () => {
    const player = createPlayer()
    const { view } = await createView(player)
    player.yaw = 0
    player.movement.moving = true
    player.movement.sprinting = true
    const velocity = { x: 0, z: -1 }
    expect(selectCharacterClip(player, velocity).name).toBe('anim-sprint')
    // Partial breach: clip selection only checks that one is running.
    player.movement.breach = { time: 0 } as DoorBreach
    const breach = selectCharacterClip(player, velocity)
    expect(breach).toEqual({ name: 'anim-door-breach', loop: false })
    expect(view.thirdPerson!.hasClip(breach.name)).toBe(true)
  })

  it('plays the roll and slide clips of an evade', async () => {
    const player = createPlayer()
    const { view } = await createView(player)
    for (const [kind, clip] of [
      ['roll-forward', 'anim-roll-forward'],
      ['roll-backward', 'anim-roll-backward'],
      ['slide-left', 'anim-slide-glide'],
      ['slide-right', 'anim-slide-glide'],
    ] as const) {
      player.movement.evade = null
      player.movement.startEvade(kind, 0, 1)
      player.movement.evade!.time = 0.2
      view.update(0.1, player)
      expect(view.thirdPerson!.activeAction!.getClip().name).toBe(clip)
    }
  })

  it('picks a third-person clip that exists for every player state', async () => {
    const player = createPlayer()
    const { view } = await createView(player)
    player.yaw = 0
    const clip = (
      state: { moving?: boolean; grounded?: boolean; posture?: PlayerPosture },
      { x = 0, y = 0, z = 0 } = {},
    ) => {
      Object.assign(player, { moving: false, grounded: true, vy: y }, state)
      player.setPosture(state.posture ?? PLAYER_POSTURES.STANDING)
      view.update(0.1, player)
      player.position.x += x * 0.1
      player.position.z += z * 0.1
      view.update(0.1, player)
      return view.thirdPerson!.activeAction!.getClip().name
    }
    const moving = { moving: true }

    expect(clip({})).toBe('anim-idle-breathing')
    expect(clip(moving, { z: -6 })).toBe('anim-run-forward')
    expect(clip(moving, { z: 6 })).toBe('anim-walk-backward')
    expect(clip(moving, { x: -6 })).toBe('anim-run-strafe-left')
    expect(clip(moving, { x: 6 })).toBe('anim-run-strafe-right')
    expect(clip({ grounded: false }, { y: 4 })).toBe('anim-jump-airborne')
    expect(clip({ grounded: false }, { y: -4 })).toBe('anim-jump-descent')
    for (const posture of Object.values(PLAYER_POSTURES)) {
      expect(() => clip({ posture })).not.toThrow()
      for (const velocity of [{ x: -6 }, { x: 6 }, { z: -6 }, { z: 6 }]) {
        expect(() => clip({ posture, ...moving }, velocity)).not.toThrow()
      }
    }
  })

  it('frames the first-person arms and hands in the lower view, centre clear', async () => {
    const player = createPlayer()
    player.setViewMode(PLAYER_VIEWS.FIRST_PERSON)
    const { view, cameraManager, controller } = await createView(player, {
      withCamera: true,
    })

    controller!.update(0.016)
    view.update(0.016, player)
    const hits = castScreen(view, cameraManager!.camera, { samples: 41 })

    const regions = regionsOf(hits)
    expect(regions.has(CHARACTER_REGIONS.HANDS)).toBe(true)
    expect(regions.has(CHARACTER_REGIONS.HEAD)).toBe(false)
    for (const hit of hits) {
      if (
        hit.region === CHARACTER_REGIONS.ARMS ||
        hit.region === CHARACTER_REGIONS.HANDS
      ) {
        expect(hit.y).toBeLessThan(0)
      }
    }
    const centreHits = hits.filter(
      (hit) => Math.abs(hit.x) < 0.2 && Math.abs(hit.y) < 0.2,
    )
    expect(centreHits).toHaveLength(0)
  })

  it(
    'shows torso, legs and shoes when looking down in first person without clipping',
    { timeout: 30000 },
    async () => {
      const player = createPlayer()
      player.setViewMode(PLAYER_VIEWS.FIRST_PERSON)
      const { view, cameraManager, controller } = await createView(player, {
        withCamera: true,
      })

      const regions = new Set()
      let closestHit = Number.POSITIVE_INFINITY
      for (const pitch of [-0.9, -1.0, -1.1, -1.2, -1.3, -1.4]) {
        player.pitch = pitch
        controller!.update(0.016)
        view.update(0.016, player)
        const hits = castScreen(view, cameraManager!.camera, { samples: 61 })
        for (const hit of hits) {
          regions.add(hit.region)
          closestHit = Math.min(closestHit, hit.distance)
        }
      }

      expect(regions.has(CHARACTER_REGIONS.TORSO)).toBe(true)
      expect(regions.has(CHARACTER_REGIONS.LEGS)).toBe(true)
      expect(regions.has(CHARACTER_REGIONS.FEET)).toBe(true)
      expect(regions.has(CHARACTER_REGIONS.ARMS)).toBe(true)
      expect(regions.has(CHARACTER_REGIONS.HANDS)).toBe(true)
      expect(regions.has(CHARACTER_REGIONS.HEAD)).toBe(false)
      expect(closestHit).toBeGreaterThanOrEqual(cameraManager!.camera.near)
    },
  )

  it('follows every posture with the visible third-person body', async () => {
    const player = createPlayer()
    const { view } = await createView(player)
    const head = view.thirdPerson!.getBone('head')
    const headHeight = (posture: PlayerPosture) => {
      player.setPosture(posture)
      // Long enough for the cross-fade to finish.
      view.update(0.016, player)
      view.update(0.3, player)
      // And for the clip leading to the stance to give way to its idle.
      view.update(2, player)
      view.update(0.3, player)
      view.group.updateMatrixWorld(true)
      return head!.getWorldPosition(new THREE.Vector3()).y
    }

    const standing = headHeight(PLAYER_POSTURES.STANDING)
    expect(standing).toBeGreaterThan(1.4)
    expect(headHeight(PLAYER_POSTURES.CROUCHED)).toBeLessThan(standing - 0.2)
    expect(headHeight(PLAYER_POSTURES.PRONE)).toBeLessThan(0.6)
    expect(headHeight(PLAYER_POSTURES.SLIDING)).toBeLessThan(1.2)
    expect(headHeight(PLAYER_POSTURES.STANDING)).toBeCloseTo(standing, 1)
  })

  it('hides its own arms and hands while a rigged weapon view is loaded', async () => {
    const player = createPlayer()
    const { view } = await createView(player)
    view.update(0.016, player)
    expect(view.firstPerson!.isRegionVisible(CHARACTER_REGIONS.ARMS)).toBe(true)
    expect(view.thirdPerson!.isRegionVisible(CHARACTER_REGIONS.HANDS)).toBe(
      true,
    )

    view.setArmsVisible(false)
    view.update(0.016, player)
    for (const rig of [view.firstPerson, view.thirdPerson]) {
      expect(rig!.isRegionVisible(CHARACTER_REGIONS.ARMS)).toBe(false)
      expect(rig!.isRegionVisible(CHARACTER_REGIONS.HANDS)).toBe(false)
      for (const region of [
        CHARACTER_REGIONS.TORSO,
        CHARACTER_REGIONS.LEGS,
        CHARACTER_REGIONS.FEET,
      ]) {
        expect(rig!.isRegionVisible(region)).toBe(true)
      }
    }

    view.setArmsVisible(true)
    view.update(0.016, player)
    expect(view.firstPerson!.isRegionVisible(CHARACTER_REGIONS.ARMS)).toBe(true)
    expect(view.thirdPerson!.isRegionVisible(CHARACTER_REGIONS.HANDS)).toBe(
      true,
    )
  })

  it('disposes both instances, detaches the group and refuses further updates', async () => {
    const player = createPlayer()
    const { view } = await createView(player)
    const scene = new THREE.Scene()
    scene.add(view.group)
    view.update(0.016, player)

    const fpsRoot = view.firstPerson!.root
    const tpsRoot = view.thirdPerson!.root
    view.dispose()

    expect(view.disposed).toBe(true)
    expect(view.group.parent).toBeNull()
    expect(fpsRoot.parent).toBeNull()
    expect(tpsRoot.parent).toBeNull()
    expect(view.firstPerson).toBeNull()
    expect(() => view.update(0.016, player)).toThrow(/disposed/)
    expect(() => view.dispose()).not.toThrow()
  })
})

describe('hair dye', () => {
  const hairMaps = (view: PlayerCharacterView) => {
    const maps = new Set()
    view.group.traverse((node) => {
      const { material } = node as THREE.Mesh<
        THREE.BufferGeometry,
        THREE.MeshBasicMaterial
      >
      if (material?.name === 'hair') maps.add(material.map)
    })
    return [...maps]
  }

  it('puts the dyed bitmap on this view only', async () => {
    const { view: natural } = await createView(createPlayer())
    const dyed = new PlayerCharacterView({
      modelFactory: pipeline.modelFactory,
      assetManager: pipeline.assetManager,
      hairTextureId: HAIR_DYE_TEXTURES.male.blond,
    })
    views.push(dyed)
    await dyed.load()

    const texture = pipeline.assetManager.get(HAIR_DYE_TEXTURES.male.blond)
    expect(hairMaps(dyed)).toEqual([texture])
    expect(hairMaps(natural)).not.toContain(texture)
  })
})

describe('clips of a body at rest', () => {
  const resting = {
    posture: 'standing' as const,
    moving: false,
    grounded: true,
    vy: 0,
    yaw: 0,
  }

  it('shows what happens to it before its idle', () => {
    const clip = (state: object) =>
      selectCharacterClip({ ...resting, ...state }).name

    expect(clip({ alive: false })).toBe('anim-fall-backward')
    expect(clip({ gesture: { clip: 'anim-gesture-fist-bump', left: 1 } })).toBe(
      'anim-gesture-fist-bump',
    )
    expect(clip({ hurtT: 0.2 })).toBe('anim-impact-reaction')
    expect(clip({ landingTimer: 0.2 })).toBe('anim-jump-landing')
  })
})
