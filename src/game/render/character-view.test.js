import * as THREE from 'three'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { PLAYER_POSTURES, PLAYER_VIEWS } from '../core/constants.js'
import { EventBus } from '../core/event-bus.js'
import { Player } from '../entities/player.js'
import { CameraController } from '../systems/camera-controller.js'
import { CameraManager } from './camera-manager.js'
import { CHARACTER_REGIONS } from './character-rig.js'
import {
  CHARACTER_FPS_BACKWARD_OFFSET,
  CHARACTER_FPS_STANCE_KNEE,
  CHARACTER_FPS_STANCE_THIGH,
  PlayerCharacterView,
} from './character-view.js'
import { createCharacterModelFactory } from './character-test-helper.js'

let pipeline
const views = []

beforeAll(async () => {
  pipeline = await createCharacterModelFactory()
})

afterEach(() => {
  while (views.length > 0) views.pop().dispose()
})

afterAll(() => {
  pipeline.assetManager.dispose()
})

function createPlayer() {
  return new Player({ id: 1, events: new EventBus() })
}

async function createView(player, { withCamera = false } = {}) {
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
function castScreen(view, camera, { samples = 41 } = {}) {
  view.group.updateMatrixWorld(true)
  camera.updateMatrixWorld(true)

  const entries = []
  for (const rig of [view.firstPerson, view.thirdPerson]) {
    if (!rig.root.visible) continue
    for (const region of Object.values(CHARACTER_REGIONS)) {
      for (const mesh of rig.getRegionMeshes(region)) {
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
        region: entry.region,
        x,
        y,
        distance: intersections[0].distance,
      })
    }
  }
  return hits
}

function regionsOf(hits) {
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
    expect(view.firstPerson.root).not.toBe(view.thirdPerson.root)
    expect(view.firstPerson.bones.size).toBe(78)
    expect(view.thirdPerson.bones.size).toBe(78)
    expect(player.viewMode).toBe(PLAYER_VIEWS.THIRD_PERSON)
  })

  it('keeps FPS and TPS representations synchronised with the player state', async () => {
    const player = createPlayer()
    player.position = { x: 2, y: 0.5, z: -3 }
    player.yaw = 0.7
    const { view } = await createView(player)

    view.update(0.016, player)

    expect(view.firstPerson.root.visible).toBe(false)
    expect(view.thirdPerson.root.visible).toBe(true)
    expect(view.thirdPerson.root.position.x).toBeCloseTo(2)
    expect(view.thirdPerson.root.position.y).toBeCloseTo(0.5)
    expect(view.thirdPerson.root.position.z).toBeCloseTo(-3)
    expect(view.thirdPerson.root.rotation.y).toBeCloseTo(0.7)
    for (const region of Object.values(CHARACTER_REGIONS)) {
      expect(view.thirdPerson.isRegionVisible(region)).toBe(true)
    }

    player.toggleView()
    player.moving = true
    player.walkPhase = Math.PI / 2
    view.update(0.016, player)

    const forwardX = -Math.sin(0.7)
    const forwardZ = -Math.cos(0.7)
    expect(view.firstPerson.root.visible).toBe(true)
    expect(view.thirdPerson.root.visible).toBe(false)
    expect(view.firstPerson.root.position.x).toBeCloseTo(
      2 - forwardX * CHARACTER_FPS_BACKWARD_OFFSET,
    )
    expect(view.firstPerson.root.position.y).toBeCloseTo(0.5)
    expect(view.firstPerson.root.position.z).toBeCloseTo(
      -3 - forwardZ * CHARACTER_FPS_BACKWARD_OFFSET,
    )
    expect(view.firstPerson.root.rotation.y).toBeCloseTo(0.7)
    expect(view.firstPerson.isRegionVisible(CHARACTER_REGIONS.HEAD)).toBe(false)
    for (const region of [
      CHARACTER_REGIONS.TORSO,
      CHARACTER_REGIONS.ARMS,
      CHARACTER_REGIONS.HANDS,
      CHARACTER_REGIONS.LEGS,
      CHARACTER_REGIONS.FEET,
    ]) {
      expect(view.firstPerson.isRegionVisible(region)).toBe(true)
    }

    // The FPS legs carry the dedicated stance on top of the same swing as the
    // TPS legs, so both representations stay in phase.
    const fpsLeg = view.firstPerson.getBone('leg_upper_left').rotation.x
    const tpsLeg = view.thirdPerson.getBone('leg_upper_left').rotation.x
    expect(tpsLeg).toBeCloseTo(0.8)
    expect(fpsLeg).toBeCloseTo(tpsLeg + CHARACTER_FPS_STANCE_THIGH)
    expect(view.firstPerson.getBone('leg_upper_right').rotation.x).toBeCloseTo(
      CHARACTER_FPS_STANCE_THIGH - 0.8,
    )
    expect(view.thirdPerson.getBone('leg_upper_right').rotation.x).toBeCloseTo(
      -0.8,
    )
    expect(view.firstPerson.getBone('leg_lower_right').rotation.x).toBeCloseTo(
      CHARACTER_FPS_STANCE_KNEE - 0.8 * 0.6,
    )
    expect(view.thirdPerson.getBone('leg_lower_right').rotation.x).toBeCloseTo(
      -0.8 * 0.6,
    )
  })

  it('frames the first-person arms and hands in the lower view, centre clear', async () => {
    const player = createPlayer()
    player.setViewMode(PLAYER_VIEWS.FIRST_PERSON)
    const { view, cameraManager, controller } = await createView(player, {
      withCamera: true,
    })

    controller.update(0.016)
    view.update(0.016, player)
    const hits = castScreen(view, cameraManager.camera, { samples: 41 })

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

  it('holds an upright first-person stance that exposes the legs when looking down', async () => {
    const player = createPlayer()
    player.setViewMode(PLAYER_VIEWS.FIRST_PERSON)
    const { view, cameraManager, controller } = await createView(player, {
      withCamera: true,
    })

    view.update(0.016, player)
    expect(view.firstPerson.getBone('leg_upper_left').rotation.x).toBeCloseTo(
      CHARACTER_FPS_STANCE_THIGH,
    )
    expect(view.firstPerson.getBone('leg_lower_left').rotation.x).toBeCloseTo(
      CHARACTER_FPS_STANCE_KNEE,
    )
    expect(view.thirdPerson.getBone('leg_upper_left').rotation.x).toBeCloseTo(0)
    expect(view.thirdPerson.getBone('leg_lower_left').rotation.x).toBeCloseTo(0)

    // Measured per pitch: the legs and boots must clear the torso on their
    // own, not only across a union of pitches.
    const samples = 61
    const total = samples * samples
    for (const pitch of [-1.0, -1.2, -1.3]) {
      player.pitch = pitch
      controller.update(0.016)
      view.update(0.016, player)
      const hits = castScreen(view, cameraManager.camera, { samples })
      const regions = regionsOf(hits)
      const count = (region) =>
        hits.filter((hit) => hit.region === region).length

      expect(regions.has(CHARACTER_REGIONS.HEAD)).toBe(false)
      expect(regions.has(CHARACTER_REGIONS.TORSO)).toBe(true)
      expect(regions.has(CHARACTER_REGIONS.ARMS)).toBe(true)
      expect(regions.has(CHARACTER_REGIONS.HANDS)).toBe(true)
      expect(count(CHARACTER_REGIONS.LEGS) / total).toBeGreaterThanOrEqual(
        0.015,
      )
      expect(count(CHARACTER_REGIONS.FEET) / total).toBeGreaterThanOrEqual(
        0.002,
      )
      for (const hit of hits) {
        expect(hit.distance).toBeGreaterThanOrEqual(cameraManager.camera.near)
      }
    }
  })

  it('follows walking, jumping and every posture with the visible body', async () => {
    const player = createPlayer()
    const { view } = await createView(player)
    const head = view.thirdPerson.getBone('head')
    const worldHead = new THREE.Vector3()

    player.moving = true
    player.walkPhase = Math.PI / 2
    view.update(0.016, player)
    expect(view.thirdPerson.getBone('leg_upper_left').rotation.x).toBeCloseTo(
      0.8,
    )
    expect(view.thirdPerson.getBone('leg_upper_right').rotation.x).toBeCloseTo(
      -0.8,
    )
    expect(view.thirdPerson.getBone('arm_upper_left').rotation.x).toBeCloseTo(
      -0.4,
    )
    expect(view.thirdPerson.getBone('arm_upper_right').rotation.x).toBeCloseTo(
      0.4,
    )
    expect(view.firstPerson.getBone('arm_upper_left').rotation.x).toBeCloseTo(
      0.9,
    )

    player.grounded = false
    view.update(0.016, player)
    expect(view.thirdPerson.getBone('leg_upper_left').rotation.x).toBeCloseTo(
      -0.5,
    )
    expect(view.thirdPerson.getBone('leg_upper_right').rotation.x).toBeCloseTo(
      0.4,
    )
    expect(view.thirdPerson.getBone('arm_upper_left').rotation.x).toBeCloseTo(
      -0.3,
    )

    player.grounded = true
    player.moving = false
    player.setPosture(PLAYER_POSTURES.STANDING)
    view.update(0.016, player)
    view.group.updateMatrixWorld(true)
    head.getWorldPosition(worldHead)
    const standingHeadY = worldHead.y
    expect(standingHeadY).toBeCloseTo(1.545, 2)

    player.setPosture(PLAYER_POSTURES.CROUCHED)
    view.update(0.016, player)
    view.group.updateMatrixWorld(true)
    head.getWorldPosition(worldHead)
    expect(worldHead.y).toBeLessThan(standingHeadY - 0.2)
    expect(view.thirdPerson.getBone('hips').position.y).toBeLessThan(0.95)

    player.setPosture(PLAYER_POSTURES.PRONE)
    view.update(0.016, player)
    view.group.updateMatrixWorld(true)
    head.getWorldPosition(worldHead)
    expect(view.thirdPerson.getBone('root').rotation.x).toBeCloseTo(
      -Math.PI / 2,
    )
    expect(worldHead.y).toBeLessThan(0.5)
    expect(worldHead.z).toBeLessThan(-1)

    player.setPosture(PLAYER_POSTURES.SLIDING)
    view.update(0.016, player)
    view.group.updateMatrixWorld(true)
    head.getWorldPosition(worldHead)
    expect(worldHead.y).toBeLessThan(1.2)
    expect(view.thirdPerson.getBone('leg_upper_right').rotation.x).toBeCloseTo(
      1.35,
    )

    player.setPosture(PLAYER_POSTURES.ROLLING)
    view.update(0.1, player)
    const firstRollAngle = view.thirdPerson.getBone('root').rotation.x
    view.update(0.1, player)
    const secondRollAngle = view.thirdPerson.getBone('root').rotation.x
    expect(firstRollAngle).toBeGreaterThan(0)
    expect(secondRollAngle).toBeGreaterThan(firstRollAngle)

    player.setPosture(PLAYER_POSTURES.STANDING)
    view.update(0.016, player)
    expect(view.thirdPerson.getBone('root').rotation.x).toBeCloseTo(0)
  })

  it('disposes both instances, detaches the group and refuses further updates', async () => {
    const player = createPlayer()
    const { view } = await createView(player)
    const scene = new THREE.Scene()
    scene.add(view.group)
    view.update(0.016, player)

    const fpsRoot = view.firstPerson.root
    const tpsRoot = view.thirdPerson.root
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
