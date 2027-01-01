import * as THREE from "three"
import { describe, expect, it } from "vitest"
import { FlashPaints, HitReaction } from "@/game/render/hit-reaction"

const monster = () => {
  const material = new THREE.MeshStandardMaterial()
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(), material)
  return {
    body: new THREE.Group().add(mesh),
    mesh,
    material,
  }
}

describe("HitReaction", () => {
  it("flashes and squashes the body, then gives it back", () => {
    const { body, mesh, material } = monster()
    const reaction = new HitReaction(new FlashPaints())
    expect(reaction.update(0.05, body, 12)).toBe(12)
    expect(mesh.material).not.toBe(material)
    expect(body.scale.y).toBeLessThan(1)

    for (let i = 0; i < 4; i++) reaction.update(0.05, body, 0)

    expect(mesh.material).toBe(material)
    expect(body.scale.toArray()).toEqual([1, 1, 1])
  })

  it("gathers damage dealt every frame into spaced reactions", () => {
    const { body } = monster()
    const reaction = new HitReaction(new FlashPaints())
    const shown = Array.from({ length: 12 }, () => reaction.update(1 / 60, body, 1))
    expect(shown.filter(Boolean).length).toBeLessThan(3)
  })

  it("gives a mesh of several materials the same flashing copies each time", () => {
    const first = new THREE.MeshStandardMaterial()
    const second = new THREE.MeshStandardMaterial()
    const worn = [first, second]
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(), worn)
    const body = new THREE.Group().add(mesh)
    const paints = new FlashPaints()
    const reaction = new HitReaction(paints)

    expect(reaction.update(0.05, body, 1)).toBe(1)
    const flashing = mesh.material as THREE.Material[]
    expect(flashing).not.toBe(worn)
    expect(flashing).toHaveLength(2)
    expect(flashing[0]).not.toBe(first)
    expect(flashing[1]).not.toBe(second)

    for (let i = 0; i < 4; i++) reaction.update(0.05, body, 0)

    expect(mesh.material).toBe(worn)

    // A list made for each flash would be garbage at once.
    reaction.update(0.05, body, 1)
    expect(mesh.material).toBe(flashing)
    paints.dispose()
  })
})
