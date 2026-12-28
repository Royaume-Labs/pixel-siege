import * as THREE from "three"
import { describe, expect, it, vi } from "vitest"
import { SceneManager } from "@/game/render/scene-manager"

describe("SceneManager", () => {
  it("owns a root scene and attaches/removes objects", () => {
    const manager = new SceneManager()
    const object = new THREE.Object3D()

    expect(manager.scene).toBeInstanceOf(THREE.Scene)
    expect(manager.add(object)).toBe(object)
    expect(manager.has(object)).toBe(true)
    expect(manager.children).toContain(object)

    expect(manager.remove(object)).toBe(object)
    expect(manager.has(object)).toBe(false)
  })

  it("rejects invalid objects", () => {
    const manager = new SceneManager()

    // @ts-expect-error: deliberately invalid input

    expect(() => manager.add(null)).toThrow(TypeError)
    // @ts-expect-error: deliberately invalid input
    expect(() => manager.remove(undefined)).toThrow(TypeError)
  })

  it("clears the scene without disposing shared resources", () => {
    const manager = new SceneManager()
    const geometry = new THREE.BoxGeometry()
    const material = new THREE.MeshBasicMaterial()
    const geometryDispose = vi.spyOn(geometry, "dispose")
    const materialDispose = vi.spyOn(material, "dispose")
    const mesh = new THREE.Mesh(geometry, material)
    manager.add(mesh)

    manager.clear()

    expect(manager.children).toHaveLength(0)
    expect(geometryDispose).not.toHaveBeenCalled()
    expect(materialDispose).not.toHaveBeenCalled()
  })

  it("disposes idempotently and refuses later operations", () => {
    const manager = new SceneManager()
    manager.add(new THREE.Object3D())

    manager.dispose()
    manager.dispose()

    expect(manager.children).toHaveLength(0)
    expect(manager.disposed).toBe(true)
    expect(() => manager.add(new THREE.Object3D())).toThrow("disposed")
  })
})
