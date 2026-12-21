import * as THREE from 'three'
import { describe, expect, it, vi } from 'vitest'
import { PLAYER_VIEWS, THIRD_PERSON_CAMERA } from '../core/constants.js'
import { EventBus } from '../core/event-bus.js'
import { Player } from '../entities/player.js'
import { CAMERA_VIEWS, CameraManager } from '../render/camera-manager.js'
import { CameraController } from './camera-controller.js'

function createController(options = {}) {
  const player = new Player({ id: 1, events: new EventBus() })
  const cameraManager = new CameraManager()
  const controller = new CameraController({
    player,
    cameraManager,
    ...options,
  })
  return { player, cameraManager, controller }
}

describe('CameraController', () => {
  it('validates its dependencies', () => {
    expect(() => new CameraController()).toThrow(TypeError)
    expect(
      () =>
        new CameraController({
          player: new Player({ id: 1, events: new EventBus() }),
        }),
    ).toThrow(TypeError)
    expect(
      () =>
        new CameraController({
          player: new Player({ id: 1, events: new EventBus() }),
          cameraManager: new CameraManager(),
          rayWorld: 3,
        }),
    ).toThrow(TypeError)
  })

  it('puts the camera at the eye in first person with the legacy rotation', () => {
    const { player, cameraManager, controller } = createController()
    player.position = { x: 1, y: 2, z: -3 }
    player.yaw = 0.5
    player.pitch = -0.2
    player.setViewMode(PLAYER_VIEWS.FIRST_PERSON)

    controller.update(0.016)

    const camera = cameraManager.camera
    expect(camera.position.x).toBeCloseTo(1)
    expect(camera.position.y).toBeCloseTo(2 + 1.64)
    expect(camera.position.z).toBeCloseTo(-3)
    expect(camera.rotation.order).toBe('YXZ')
    expect(camera.rotation.x).toBeCloseTo(-0.2)
    expect(camera.rotation.y).toBeCloseTo(0.5)
    expect(camera.rotation.z).toBeCloseTo(0)
    expect(cameraManager.viewMode).toBe(CAMERA_VIEWS.FIRST_PERSON)
  })

  it('frames the third-person shoulder camera like the legacy camera', () => {
    const { player, cameraManager, controller } = createController()
    player.position = { x: 0, y: 0, z: 0 }
    player.yaw = 0
    player.pitch = 0

    controller.update(0.016)

    const camera = cameraManager.camera
    expect(camera.position.x).toBeCloseTo(THIRD_PERSON_CAMERA.SHOULDER_OFFSET)
    expect(camera.position.y).toBeCloseTo(THIRD_PERSON_CAMERA.HEAD_HEIGHT)
    expect(camera.position.z).toBeCloseTo(THIRD_PERSON_CAMERA.DISTANCE)
    expect(cameraManager.viewMode).toBe(CAMERA_VIEWS.THIRD_PERSON)

    const direction = new THREE.Vector3()
    camera.getWorldDirection(direction)
    expect(direction.z).toBeLessThan(-0.99)
    expect(direction.y).toBeCloseTo(0, 6)
  })

  it('pulls the third-person camera in front of a wall and clamps its height', () => {
    const rayWorld = vi.fn(() => ({ t: 2 }))
    const { player, cameraManager, controller } = createController({ rayWorld })
    player.position = { x: 0, y: 0, z: 0 }
    player.yaw = 0
    player.pitch = 0

    controller.update(0.016)

    expect(rayWorld).toHaveBeenCalledTimes(1)
    expect(rayWorld.mock.calls[0].slice(0, 3)).toEqual([
      THIRD_PERSON_CAMERA.SHOULDER_OFFSET,
      THIRD_PERSON_CAMERA.HEAD_HEIGHT,
      0,
    ])
    expect(cameraManager.camera.position.z).toBeCloseTo(
      2 - THIRD_PERSON_CAMERA.OCCLUSION_MARGIN,
    )

    const closeRay = vi.fn(() => ({ t: 0.2 }))
    const second = createController({ rayWorld: closeRay })
    second.controller.update(0.016)
    expect(second.cameraManager.camera.position.z).toBeCloseTo(
      THIRD_PERSON_CAMERA.MIN_DISTANCE,
    )

    const lookingUp = createController()
    lookingUp.player.pitch = 0.5
    lookingUp.controller.update(0.016)
    expect(lookingUp.cameraManager.camera.position.y).toBeCloseTo(
      THIRD_PERSON_CAMERA.MIN_HEIGHT,
    )
  })

  it('switches the camera to first person when the player dies and resets the fov', () => {
    const { player, cameraManager, controller } = createController()
    player.position = { x: 4, y: 1, z: 2 }
    cameraManager.setFov(30)

    controller.update(0.016)
    expect(cameraManager.camera.fov).toBe(78)

    player.die()
    controller.update(0.016)

    expect(cameraManager.viewMode).toBe(CAMERA_VIEWS.FIRST_PERSON)
    expect(cameraManager.camera.position.x).toBeCloseTo(4)
    expect(cameraManager.camera.position.y).toBeCloseTo(1 + 1.64)
    expect(cameraManager.camera.position.z).toBeCloseTo(2)
  })
})
