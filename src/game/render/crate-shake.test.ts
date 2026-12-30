import * as THREE from "three"
import { describe, expect, it, vi } from "vitest"
import { FACING, loaded, loadedCrate, node, OPEN, roomOf, run } from "@/game/render/crate-test-helper"
import { beamLevel, flare, SHAKE_SECONDS, shakeAside, shakeGlow, shakeTurn, shakeWhole } from "@/game/render/crate-opening"

describe("the shake of a crate told to open", () => {
  it("is dark in its seam while it waits, shakes for 0.45 s when told to open, hardest at once, and glows at its brightest until its lid has moved", () => {
    // Nothing before the crate is told.
    expect(shakeWhole(-1)).toBe(0)
    expect(shakeWhole(0)).toBe(0)
    expect(shakeAside(-1)).toBe(0)
    expect(shakeTurn(-1)).toBe(0)
    expect(shakeGlow(-1)).toBe(0)
    // Whole a quarter of a second in, then ebbing to still by 0.45 s, never back.
    expect(shakeWhole(0.1)).toBe(1)
    expect(shakeWhole(0.25)).toBe(1)
    expect(shakeWhole(0.35)).toBeGreaterThan(0)
    expect(shakeWhole(0.35)).toBeLessThan(1)
    expect(shakeWhole(SHAKE_SECONDS)).toBe(0)
    expect(shakeWhole(9)).toBe(0)
    // As far at most as it is thrown, aside and in turn.
    for (let frame = 0; frame < 30; frame++) {
      const since = frame / 60

      expect(Math.abs(shakeAside(since))).toBeLessThanOrEqual(0.035 * shakeWhole(since) + 1e-9)
      expect(Math.abs(shakeTurn(since))).toBeLessThanOrEqual(0.04 * shakeWhole(since) + 1e-9)
    }
    // The glow: whole as soon as told, whole until the lid has moved for a frame, gone 0.1 s later.
    expect(shakeGlow(0)).toBe(1)
    expect(shakeGlow(SHAKE_SECONDS)).toBe(1)
    expect(shakeGlow(SHAKE_SECONDS + 0.05)).toBe(1)
    expect(shakeGlow(SHAKE_SECONDS + 0.15)).toBe(0)
    expect(flare(0)).toBe(0)
    expect(flare(0.11)).toBeCloseTo(1, 2)
    expect(flare(2)).toBeLessThan(0.01)
    expect(beamLevel(0.2)).toBe(0)
    expect(beamLevel(0.8)).toBe(1)
  })
})

describe("the room of a crate told to open", () => {
  it("keeps the glow of its model dark while the crate waits, lights it from the cue of its button and lets it fade, never over what its file gives; its ledge and its seam light as much", async () => {
    const gltf = loadedCrate(true)
    const own = (gltf.scene.getObjectByName("glow") as THREE.Mesh).material as THREE.MeshStandardMaterial
    const stage = await roomOf(gltf)

    const shown = node<THREE.Mesh>(stage, "glow").material as THREE.MeshStandardMaterial
    const ledge = node<THREE.Mesh>(stage, "seam-glow")
    const light = node<THREE.PointLight>(stage, "seam-light")
    // Through a copy: the rest of the model keeps its materials. The ledge shows all the same: the plate lies under the lid until it lifts.
    expect(shown).not.toBe(own)
    expect(own.emissiveIntensity).toBe(3)
    expect(ledge.visible).toBe(true)
    // However long it waits, a crate nobody hovers is dark in its seam: no light to the eye, no ledge, its plate unlit.
    run(stage, 5)
    expect(shown.emissiveIntensity).toBe(0)
    expect(light.intensity).toBe(0)
    expect((ledge.material as THREE.MeshBasicMaterial).opacity).toBe(0)
    // The button hovered: the plate lights up to what its file gives, the seam light and the ledge with it; let go, they fade to nothing.
    stage.cue?.(true)
    run(stage, 2)
    expect(shown.emissiveIntensity).toBe(3)
    expect(light.intensity).toBeGreaterThan(0)
    const lit = { light: light.intensity, ledge: (ledge.material as THREE.MeshBasicMaterial).opacity }
    stage.cue?.(false)
    run(stage, 2)
    expect(shown.emissiveIntensity).toBeLessThan(0.1)
    expect(light.intensity).toBeLessThan(0.1)
    expect((ledge.material as THREE.MeshBasicMaterial).opacity).toBeLessThan(0.1)
    expect(lit.light).toBeGreaterThan(1)
    // The flare is the light's: the plate never burns over its file.
    stage.open()
    run(stage, SHAKE_SECONDS + 0.12)
    expect(shown.emissiveIntensity).toBe(3)
    expect(light.intensity / lit.light).toBeGreaterThan(1)
    // Three seconds on, the flare is over: seen from above, the open top no longer blazes. The plate keeps two fifths of its file, the beam as much of its whole.
    run(stage, 3)
    expect(shown.emissiveIntensity).toBeGreaterThan(0.9)
    expect(shown.emissiveIntensity).toBeLessThan(1.5)
    expect(((node<THREE.Group>(stage, "beam").children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity).toBeCloseTo(0.4, 1)
    stage.dispose()
  })

  it("shakes when it is told to open, frame by frame, its seam at its brightest, and its lid moves only once the shake is over", async () => {
    const stage = await roomOf(loadedCrate(true))

    const crate = node<THREE.Group>(stage, "crate")
    const lid = node<THREE.Object3D>(stage, "lid")
    const light = node<THREE.PointLight>(stage, "seam-light")
    const plate = () => (node<THREE.Mesh>(stage, "glow").material as THREE.MeshStandardMaterial).emissiveIntensity
    // What the seam shows while the button is hovered: the shake outshines it.
    stage.cue?.(true)
    run(stage, 1)
    const hovered = light.intensity
    stage.cue?.(false)
    run(stage, 2)
    expect(hovered).toBeGreaterThan(1)
    expect(light.intensity).toBeLessThan(0.1)
    const camera = stage.camera.position.clone()
    const lifted = vi.fn()
    const opening = stage.open()
    opening.then(lifted)

    // Frame by frame through the shake: aside and back, never twice the same way, from side to side about nineteen times a second, in the pose of the shop; the seam at its brightest from the first frame; the lid shut; the camera still.
    const asides: number[] = []
    const turns: number[] = []
    const frames = Math.round(SHAKE_SECONDS * 60)

    for (let frame = 0; frame < frames; frame++) {
      stage.tick(1 / 60)
      const since = (frame + 1) / 60

      asides.push(crate.position.x)
      turns.push(crate.rotation.y - FACING)
      expect(crate.position.x, `frame ${frame}`).toBeCloseTo(shakeAside(since), 6)
      expect(crate.rotation.y - FACING, `frame ${frame}`).toBeCloseTo(shakeTurn(since), 6)
      expect(crate.position.y, `frame ${frame}`).toBe(0)
      expect(lid.quaternion.x, `frame ${frame}`).toBe(0)
      expect(light.intensity, `frame ${frame}`).toBeGreaterThan(0)
      // The brightest the seam ever shows while the lid is shut: over the cue of the button.
      expect(light.intensity, `frame ${frame}`).toBeGreaterThan(hovered * 1.3)
      expect(plate(), `frame ${frame}`).toBe(3)
      expect(stage.camera.position.equals(camera), `frame ${frame}`).toBe(true)
    }

    // It trembles: a change of side more than fifteen times in its first quarter second, and never a climb back to its hardest.
    const sides = asides.slice(0, 15).map(Math.sign)
    expect(sides.filter((side, at) => at > 0 && side !== sides[at - 1]).length).toBeGreaterThan(8)
    expect(Math.max(...asides.map(Math.abs))).toBeGreaterThan(0.02)
    expect(Math.abs(asides[0]!)).toBeGreaterThan(Math.abs(asides.at(-1)!))
    expect(Math.max(...turns.map(Math.abs))).toBeGreaterThan(0.01)
    expect(lifted).not.toHaveBeenCalled()
    expect(opening).toBe(stage.open())
    // The frame the shake is over: the lid starts, the light keeps its level, and the crate stands straight again.
    stage.tick(1 / 60)
    expect(crate.position.x).toBeCloseTo(0, 10)
    expect(crate.rotation.y - FACING).toBeCloseTo(0, 10)
    expect(lid.quaternion.x).toBeGreaterThan(0)
    expect(light.intensity).toBeGreaterThan(0)
    run(stage, 1.2)
    expect(lid.quaternion.x).toBeCloseTo(OPEN[0]!, 3)
    await loaded()
    expect(lifted).toHaveBeenCalledOnce()
    stage.dispose()
  })

  it("told while it still falls, shakes from the frame it stands, then opens: the click is not lost", async () => {
    const stage = await roomOf(loadedCrate())

    const crate = node<THREE.Group>(stage, "crate")
    const lid = node<THREE.Object3D>(stage, "lid")
    const lifted = vi.fn()
    // Half a second in: the crate is still falling. It is told to open all the same.
    run(stage, 0.5)
    stage.open().then(lifted)
    // Falling still: it falls as it would, straight and shut, told or not.
    run(stage, 0.1)
    for (let frame = 0; frame < 12; frame++) {
      stage.tick(1 / 60)
      expect(crate.position.x, `frame ${frame}`).toBe(0)
      expect(lid.quaternion.x, `frame ${frame}`).toBe(0)
    }
    // It stands: the shake starts there, the lid shut through it, and opens as it is over.
    run(stage, 0.1)
    let shaken = 0

    for (let frame = 0; frame < 30; frame++) {
      stage.tick(1 / 60)
      if (crate.position.x !== 0) shaken++
      expect(crate.position.y, `frame ${frame}`).toBe(0)
    }
    expect(shaken).toBeGreaterThan(20)
    expect(lifted).not.toHaveBeenCalled()
    run(stage, 1.2)
    expect(lid.quaternion.x).toBeCloseTo(OPEN[0]!, 3)
    await loaded()
    expect(lifted).toHaveBeenCalledOnce()
    stage.dispose()
  })
})
