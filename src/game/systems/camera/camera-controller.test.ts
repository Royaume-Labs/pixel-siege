import * as THREE from 'three'
import { describe, expect, it, vi } from 'vitest'
import { EventBus } from '../../core/event-bus.ts'
import {
  PLAYER_DIMENSIONS,
  PLAYER_VIEWS,
} from '../../entities/player/player-state.ts'
import {
  CAMERA_DEFAULTS,
  CAMERA_VIEWS,
  CameraManager,
} from '../../render/camera-manager.ts'
import { Player } from '../../entities/player/player.ts'
import { CAMERA, CameraController } from './camera-controller.ts'
import type { CameraControllerOptions } from './camera-controller.ts'
import { CAMERA_COLLISION } from './camera-collision.ts'
import { THIRD_PERSON_CAMERA } from '../../core/constants.ts'

function createController(options: CameraControllerOptions = {}) {
  const events = new EventBus()
  const player = new Player({ id: 1, events })
  const cameraManager = new CameraManager()
  const controller = new CameraController({ player, cameraManager, ...options })
  return { events, player, cameraManager, controller }
}

function createCameraStub() {
  return {
    fov: CAMERA_DEFAULTS.fov,
    position: { set: vi.fn() },
    rotation: { set: vi.fn(), z: 0 },
    lookAt: vi.fn(),
    updateProjectionMatrix: vi.fn(),
  }
}

describe('CameraController', () => {
  it('exposes the legacy camera constants', () => {
    expect(CAMERA.fov).toBe(CAMERA_DEFAULTS.fov)
    expect(CAMERA.fov).toBe(78)
    expect(CAMERA.zoomInSpeed).toBe(5)
    expect(CAMERA.zoomOutSpeed).toBe(6)
    expect(CAMERA.recoilPitchFactor).toBe(0.05)
    expect(CAMERA.shakeAmplitude).toBe(0.35)
    expect(CAMERA.shakeDecay).toBe(2.4)
    expect(CAMERA.lookAheadDistance).toBe(12)
  })

  it('starts idle and returns null without a player', () => {
    const controller = new CameraController()

    expect(controller.update(0.016)).toBeNull()
    expect(controller.shake).toBe(0)
    expect(controller.zoom).toBe(1)
    expect(controller.zoomT).toBe(0)
    expect(controller.view).toBe(PLAYER_VIEWS.THIRD_PERSON)
    expect(controller.disposed).toBe(false)
  })

  it('puts the camera at the eye in first person with the legacy rotation', () => {
    const { player, cameraManager, controller } = createController()
    player.position.x = 1
    player.position.y = 2
    player.position.z = -3
    player.yaw = 0.5
    player.pitch = -0.2
    player.setViewMode(PLAYER_VIEWS.FIRST_PERSON)

    const pose = controller.update(0.016)!

    const camera = cameraManager.camera
    expect(camera.position.x).toBeCloseTo(1)
    expect(camera.position.y).toBeCloseTo(2 + PLAYER_DIMENSIONS.eyeHeight)
    expect(camera.position.z).toBeCloseTo(-3)
    expect(camera.rotation.order).toBe('YXZ')
    expect(camera.rotation.x).toBeCloseTo(-0.2)
    expect(camera.rotation.y).toBeCloseTo(0.5)
    expect(camera.rotation.z).toBeCloseTo(0)
    expect(camera.fov).toBe(CAMERA.fov)
    expect(cameraManager.viewMode).toBe(CAMERA_VIEWS.FIRST_PERSON)
    expect(controller.view).toBe(PLAYER_VIEWS.FIRST_PERSON)
    expect(pose).toBe(controller.pose)
    expect(pose.view).toBe(PLAYER_VIEWS.FIRST_PERSON)
    expect(pose.mode).toBe('rotation')
    expect(pose.fov).toBe(CAMERA.fov)
    expect(pose.rotation.order).toBe('YXZ')
  })

  it('adds the weapon recoil pitch in first person', () => {
    const { player, cameraManager, controller } = createController()
    player.setViewMode(PLAYER_VIEWS.FIRST_PERSON)
    player.pitch = 0.1
    player.recoil = 1

    controller.update(0.016)

    expect(cameraManager.camera.rotation.x).toBeCloseTo(
      0.1 + 1 * CAMERA.recoilPitchFactor,
    )
  })

  it('frames the character left of and below the screen centre in third person', () => {
    const { player, cameraManager, controller } = createController()
    player.position.x = 1
    player.position.y = 2
    player.position.z = -3
    player.yaw = 0
    player.pitch = 0

    const pose = controller.update(0.016)!

    const camera = cameraManager.camera
    expect(camera.position.x).toBeCloseTo(1 + CAMERA_COLLISION.shoulderOffset)
    expect(camera.position.y).toBeCloseTo(2 + THIRD_PERSON_CAMERA.PIVOT_HEIGHT)
    expect(camera.position.z).toBeCloseTo(-3 + CAMERA_COLLISION.maxDistance)
    expect(cameraManager.viewMode).toBe(CAMERA_VIEWS.THIRD_PERSON)
    expect(controller.view).toBe(PLAYER_VIEWS.THIRD_PERSON)
    expect(pose.mode).toBe('lookAt')
    // Parallel to the aim: no turn towards the character.
    expect(pose.lookAt.x).toBeCloseTo(1 + CAMERA_COLLISION.shoulderOffset)
    expect(pose.lookAt.y).toBeCloseTo(2 + THIRD_PERSON_CAMERA.PIVOT_HEIGHT)
    expect(pose.lookAt.z).toBeCloseTo(
      pose.position.z - CAMERA.lookAheadDistance,
    )

    const direction = new THREE.Vector3()
    camera.getWorldDirection(direction)
    expect(direction.z).toBeLessThan(-0.99)
    expect(direction.y).toBeCloseTo(0, 6)
  })

  it('follows the player yaw and pitch in third person', () => {
    const { player, cameraManager, controller } = createController()
    player.yaw = Math.PI / 2
    player.pitch = 0.15

    const pose = controller.update(0.016)!

    const cp = Math.cos(player.pitch)
    const sp = Math.sin(player.pitch)
    const sy = Math.sin(player.yaw)
    const cy = Math.cos(player.yaw)
    const rx = cy * CAMERA_COLLISION.shoulderOffset
    const rz = -sy * CAMERA_COLLISION.shoulderOffset
    const ox = player.position.x + rx
    const oz = player.position.z + rz
    const oy = player.feetY + THIRD_PERSON_CAMERA.PIVOT_HEIGHT
    const bx = sy * cp
    const by = -sp
    const bz = cy * cp

    const camera = cameraManager.camera
    expect(camera.position.x).toBeCloseTo(
      ox + bx * CAMERA_COLLISION.maxDistance,
    )
    expect(camera.position.y).toBeCloseTo(
      oy + by * CAMERA_COLLISION.maxDistance,
    )
    expect(camera.position.z).toBeCloseTo(
      oz + bz * CAMERA_COLLISION.maxDistance,
    )
    const fx = -sy * cp
    const fy = sp
    const fz = -cy * cp
    expect(pose.lookAt.x).toBeCloseTo(pose.position.x + fx * 12)
    expect(pose.lookAt.y).toBeCloseTo(pose.position.y + fy * 12)
    expect(pose.lookAt.z).toBeCloseTo(pose.position.z + fz * 12)
  })

  it('pulls the third-person camera in front of a wall and clamps its height', () => {
    const rayWorld = vi.fn((..._args: unknown[]) => ({
      t: 2,
      col: null,
      ground: false,
    }))
    const { player, cameraManager, controller } = createController({
      world: { rayWorld },
    })
    player.position.x = 0
    player.position.y = 0
    player.position.z = 0
    player.yaw = 0
    player.pitch = 0

    controller.update(0.016)

    // One ray to the side for the pivot, one backwards for the camera.
    expect(rayWorld).toHaveBeenCalledTimes(2)
    const back = rayWorld.mock.calls[1]
    expect(back[3]).toBeCloseTo(0)
    expect(back[4]).toBeCloseTo(0)
    expect(back[5]).toBeCloseTo(1)
    expect(back[6]).toBe(CAMERA_COLLISION.maxDistance)
    expect(cameraManager.camera.position.z).toBeCloseTo(
      2 - CAMERA_COLLISION.margin,
    )
    expect(controller.pose.position.z).toBeCloseTo(2 - CAMERA_COLLISION.margin)
    expect(controller.collision.hit).toBe(true)

    const closeRay = vi.fn((..._args: unknown[]) => ({
      t: 0.2,
      col: null,
      ground: false,
    }))
    const second = createController({ world: { rayWorld: closeRay } })
    second.player.yaw = 0
    second.controller.update(0.016)
    expect(second.cameraManager.camera.position.z).toBeCloseTo(
      CAMERA_COLLISION.minDistance,
    )

    const lookingUp = createController()
    lookingUp.player.pitch = 0.5
    lookingUp.controller.update(0.016)
    expect(lookingUp.cameraManager.camera.position.y).toBeCloseTo(
      CAMERA_COLLISION.floorY,
    )
  })

  it('switches between first and third person without moving the player', () => {
    const { events, player, cameraManager, controller } = createController()
    player.position.x = 4
    player.position.y = 1
    player.position.z = 2
    player.yaw = 0
    const before = { ...player.position }
    const views: string[] = []
    events.on('player-view-changed', ({ view }: { view: string }) => {
      views.push(view)
    })

    controller.update(0.016)
    expect(cameraManager.viewMode).toBe(CAMERA_VIEWS.THIRD_PERSON)
    expect(cameraManager.camera.position.z).toBeGreaterThan(2)

    player.toggleView()
    controller.update(0.016)
    expect(cameraManager.viewMode).toBe(CAMERA_VIEWS.FIRST_PERSON)
    expect(cameraManager.camera.position.x).toBeCloseTo(4)
    expect(cameraManager.camera.position.y).toBeCloseTo(
      1 + PLAYER_DIMENSIONS.eyeHeight,
    )
    expect(cameraManager.camera.position.z).toBeCloseTo(2)

    player.toggleView()
    controller.update(0.016)
    expect(cameraManager.viewMode).toBe(CAMERA_VIEWS.THIRD_PERSON)
    expect(cameraManager.camera.position.z).toBeGreaterThan(2)
    expect(views).toEqual([
      PLAYER_VIEWS.FIRST_PERSON,
      PLAYER_VIEWS.THIRD_PERSON,
    ])
    expect(player.position).toEqual(before)
    expect(player.yaw).toBe(0)
    expect(player.pitch).toBe(0)
  })

  it('forces the first-person camera when the player is dead', () => {
    const { player, cameraManager, controller } = createController()
    player.position.x = 4
    player.position.y = 1
    player.position.z = 2
    cameraManager.setFov(30)

    controller.update(0.016)
    expect(cameraManager.camera.fov).toBe(CAMERA.fov)

    player.die()
    controller.update(0.016)

    expect(cameraManager.viewMode).toBe(CAMERA_VIEWS.FIRST_PERSON)
    expect(controller.view).toBe(PLAYER_VIEWS.FIRST_PERSON)
    expect(cameraManager.camera.position.x).toBeCloseTo(4)
    expect(cameraManager.camera.position.y).toBeCloseTo(
      1 + PLAYER_DIMENSIONS.eyeHeight,
    )
    expect(cameraManager.camera.position.z).toBeCloseTo(2)
  })

  it('smooths the sniper zoom fov in first person and restores it', () => {
    const { player, cameraManager, controller } = createController()
    player.setViewMode(PLAYER_VIEWS.FIRST_PERSON)
    controller.setZoom(2)

    controller.update(0.05)
    expect(cameraManager.camera.fov).toBeCloseTo(
      CAMERA.fov + (CAMERA.fov / 2 - CAMERA.fov) * (0.05 * 5),
    )
    for (let i = 0; i < 10; i++) controller.update(0.05)
    expect(cameraManager.camera.fov).toBeCloseTo(CAMERA.fov / 2)

    controller.setZoom(1)
    controller.update(0.05)
    expect(cameraManager.camera.fov).toBe(CAMERA.fov)
  })

  it('comes in over the shoulder and zooms when aiming in third person', () => {
    const { player, cameraManager, controller } = createController()
    player.yaw = 0
    controller.setZoom(4)

    for (let i = 0; i < 10; i++) controller.update(0.1)

    expect(cameraManager.camera.fov).toBeCloseTo(
      CAMERA.fov / THIRD_PERSON_CAMERA.AIM_MAX_ZOOM,
    )
    expect(cameraManager.camera.position.z).toBeCloseTo(
      player.position.z + THIRD_PERSON_CAMERA.AIM_DISTANCE,
    )
    expect(cameraManager.camera.position.x).toBeCloseTo(
      player.position.x + THIRD_PERSON_CAMERA.AIM_SHOULDER_OFFSET,
    )
  })

  it('moves the head with the steps unless the player turned it off', () => {
    const { player, controller } = createController()
    player.setViewMode(PLAYER_VIEWS.FIRST_PERSON)
    player.grounded = true
    player.movement.velocity.x = 6
    const eye = player.feetY + PLAYER_DIMENSIONS.eyeHeight

    controller.update(0.1)
    expect(controller.pose.position.y).not.toBeCloseTo(eye, 3)

    controller.headBob = false
    controller.update(0.1)
    expect(controller.pose.position.y).toBeCloseTo(eye)
  })

  it('validates the zoom factor', () => {
    const { controller } = createController()

    expect(() => controller.setZoom(0)).toThrow(RangeError)
    expect(() => controller.setZoom(-2)).toThrow(RangeError)
    expect(() => controller.setZoom(Number.NaN)).toThrow(RangeError)
  })

  it('applies the deterministic camera shake offset and decays it', () => {
    const { player, cameraManager, controller } = createController({
      random: () => 1,
    })
    player.yaw = 0
    player.setViewMode(PLAYER_VIEWS.FIRST_PERSON)
    controller.addShake(2)

    controller.update(0.1)

    const offset = 0.5 * 2 * CAMERA.shakeAmplitude
    const camera = cameraManager.camera
    expect(camera.position.x).toBeCloseTo(offset)
    expect(camera.position.y).toBeCloseTo(PLAYER_DIMENSIONS.eyeHeight + offset)
    expect(camera.rotation.x).toBeCloseTo(offset * 0.3)
    expect(camera.rotation.y).toBeCloseTo(offset * 0.3)
    expect(camera.rotation.z).toBeCloseTo(offset * 0.4)
    expect(controller.shake).toBeCloseTo(2 - 0.1 * CAMERA.shakeDecay)

    controller.addShake(1)
    expect(controller.shake).toBeCloseTo(2 - 0.1 * CAMERA.shakeDecay)
    controller.addShake(5)
    expect(controller.shake).toBe(5)

    for (let i = 0; i < 100; i++) controller.update(0.1)
    expect(controller.shake).toBe(0)
    expect(controller.shakeX).toBe(0)
    expect(controller.shakeY).toBe(0)
    expect(camera.position.x).toBeCloseTo(0)
    expect(() => controller.addShake(-1)).toThrow(RangeError)
    expect(() => controller.addShake(Number.NaN)).toThrow(RangeError)
  })

  it('adds a camera roll from the shake in third person', () => {
    const { cameraManager, controller } = createController({
      random: () => 1,
    })
    controller.player!.yaw = 0
    controller.addShake(2)

    controller.update(0.1)

    const camera = cameraManager.camera
    expect(camera.position.x).toBeCloseTo(
      CAMERA_COLLISION.shoulderOffset + 0.35,
    )
    expect(camera.position.y).toBeCloseTo(
      THIRD_PERSON_CAMERA.PIVOT_HEIGHT + 0.35,
    )
    expect(camera.rotation.z).toBeCloseTo(0.35 * 0.4, 2)
    expect(controller.pose.roll).toBeCloseTo(0.35 * 0.4)
  })

  it('drives a plain camera object without a camera manager', () => {
    const player = new Player({ id: 1, events: new EventBus() })
    const camera = createCameraStub()
    const controller = new CameraController({ player, camera })
    player.position.x = 2
    player.position.z = -1
    player.yaw = 0.25
    player.pitch = -0.1
    player.setViewMode(PLAYER_VIEWS.FIRST_PERSON)

    const pose = controller.update(0.016)!

    expect(camera.position.set).toHaveBeenCalledWith(
      pose.position.x,
      pose.position.y,
      pose.position.z,
    )
    expect(camera.rotation.set).toHaveBeenCalledWith(-0.1, 0.25, 0, 'YXZ')
    expect(camera.fov).toBe(CAMERA.fov)
    expect(camera.updateProjectionMatrix).toHaveBeenCalledTimes(1)
    controller.update(0.016)
    expect(camera.updateProjectionMatrix).toHaveBeenCalledTimes(1)

    controller.setZoom(2)
    for (let i = 0; i < 10; i++) controller.update(0.05)
    expect(camera.fov).toBeCloseTo(CAMERA.fov / 2)
    expect(camera.updateProjectionMatrix).toHaveBeenCalledTimes(5)

    player.setViewMode(PLAYER_VIEWS.THIRD_PERSON)
    controller.setZoom(1)
    controller.update(0.016)
    expect(camera.lookAt).toHaveBeenCalledWith(
      pose.lookAt.x,
      pose.lookAt.y,
      pose.lookAt.z,
    )
  })

  it('lets the camera, manager, world and player be swapped and reset', () => {
    const events = new EventBus()
    const player = new Player({ id: 1, events, yaw: 0 })
    const worldA = {
      rayWorld: vi.fn((..._args: unknown[]) => ({
        t: 2,
        col: null,
        ground: false,
      })),
    }
    const worldB = { rayWorld: vi.fn(() => null) }
    const controller = new CameraController()

    controller.setPlayer(player)
    controller.setWorld(worldA)
    controller.setWorld(worldB)
    controller.update(0.016)
    expect(controller.pose.position.z).toBeCloseTo(CAMERA_COLLISION.maxDistance)

    controller.setCameraManager(new CameraManager())
    controller.update(0.016)
    expect(controller.pose.position.z).toBeCloseTo(CAMERA_COLLISION.maxDistance)

    const camera = createCameraStub()
    controller.setCamera(camera)
    controller.update(0.016)
    expect(camera.lookAt).toHaveBeenCalledTimes(1)

    player.setViewMode(PLAYER_VIEWS.FIRST_PERSON)
    controller.setZoom(2)
    controller.addShake(3)
    controller.reset()
    expect(controller.shake).toBe(0)
    expect(controller.shakeX).toBe(0)
    expect(controller.shakeY).toBe(0)
    expect(controller.zoom).toBe(1)
    expect(controller.zoomT).toBe(0)
    expect(controller.view).toBe(PLAYER_VIEWS.THIRD_PERSON)
  })

  it('computes the pose without any camera attached', () => {
    const events = new EventBus()
    const player = new Player({ id: 1, events, yaw: 0 })
    const controller = new CameraController({ player })

    const pose = controller.update(0.016)!

    expect(pose.position.z).toBeCloseTo(CAMERA_COLLISION.maxDistance)
    expect(pose.lookAt.z).toBeCloseTo(
      pose.position.z - CAMERA.lookAheadDistance,
    )
    expect(controller.camera).toBeNull()
  })

  it('disposes its references and refuses further use', () => {
    const { player, cameraManager, controller } = createController()
    controller.dispose()
    controller.dispose()

    expect(controller.disposed).toBe(true)
    expect(controller.cameraManager).toBeNull()
    expect(controller.player).toBeNull()
    expect(controller.update(0.016, player)).toBeNull()
    expect(() => controller.setZoom(2)).toThrow(/disposed/)
    expect(() => controller.addShake(1)).toThrow(/disposed/)
    expect(() => controller.setCamera(cameraManager.camera)).toThrow(/disposed/)
    expect(() => controller.setCameraManager(cameraManager)).toThrow(/disposed/)
    expect(() => controller.setWorld(null)).toThrow(/disposed/)
    expect(() => controller.setPlayer(player)).toThrow(/disposed/)
  })
})
