import * as THREE from 'three'
import { describe, expect, it, vi } from 'vitest'
import {
  CAMERA_DEFAULTS,
  CAMERA_VIEWS,
  CameraManager,
} from './camera-manager.ts'

describe('CameraManager', () => {
  it('creates a perspective camera with the legacy defaults', () => {
    const manager = new CameraManager()

    expect(manager.camera).toBeInstanceOf(THREE.PerspectiveCamera)
    expect(manager.camera.fov).toBe(CAMERA_DEFAULTS.fov)
    expect(manager.camera.aspect).toBe(CAMERA_DEFAULTS.aspect)
    expect(manager.camera.near).toBe(CAMERA_DEFAULTS.near)
    expect(manager.camera.far).toBe(CAMERA_DEFAULTS.far)
    expect(manager.viewMode).toBe(CAMERA_VIEWS.THIRD_PERSON)
  })

  it('supports first-person and third-person view modes', () => {
    const manager = new CameraManager()

    manager.setViewMode(CAMERA_VIEWS.FIRST_PERSON)
    expect(manager.viewMode).toBe('first-person')

    manager.setViewMode(CAMERA_VIEWS.THIRD_PERSON)
    expect(manager.viewMode).toBe('third-person')
    expect(() => manager.setViewMode('orbit')).toThrow(RangeError)
    expect(() => new CameraManager({ viewMode: 'orbit' })).toThrow(RangeError)
  })

  it('updates aspect ratio and projection on resize', () => {
    const manager = new CameraManager()
    const update = vi.spyOn(manager.camera, 'updateProjectionMatrix')

    manager.resize(1600, 900)

    expect(manager.camera.aspect).toBeCloseTo(1600 / 900)
    expect(update).toHaveBeenCalledTimes(1)
    expect(() => manager.resize(0, 900)).toThrow(RangeError)
  })

  it('updates the field of view', () => {
    const manager = new CameraManager()
    const update = vi.spyOn(manager.camera, 'updateProjectionMatrix')

    manager.setFov(40)

    expect(manager.camera.fov).toBe(40)
    expect(update).toHaveBeenCalledTimes(1)
    expect(() => manager.setFov(-1)).toThrow(RangeError)
  })

  it('disposes idempotently and detaches the camera', () => {
    const manager = new CameraManager()
    const parent = new THREE.Group()
    parent.add(manager.camera)

    manager.dispose()
    manager.dispose()

    expect(manager.camera.parent).toBeNull()
    expect(manager.disposed).toBe(true)
    expect(() => manager.resize(800, 600)).toThrow('disposed')
  })
})
