import * as THREE from "three"
import { describe, expect, it } from "vitest"
import { CameraManager } from "@/game/render/camera-manager"

describe("CameraManager", () => {
  it("disposes idempotently and detaches the camera", () => {
    const manager = new CameraManager()
    const parent = new THREE.Group()
    parent.add(manager.camera)

    manager.dispose()
    manager.dispose()

    expect(manager.camera.parent).toBeNull()
    expect(manager.disposed).toBe(true)
    expect(() => manager.resize(800, 600)).toThrow("disposed")
  })
})
