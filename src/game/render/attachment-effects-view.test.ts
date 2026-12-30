import * as THREE from "three"
import { describe, expect, it, vi } from "vitest"
import { AttachmentEffectsView, laserShown, type AimWorld, type HolderState, type WeaponAim } from "@/game/render/attachment-effects-view"

/** A weapon shown: its holder at the origin, eye at 1.6, looking straight down -Z, standing still; its devices a metre before them. */
const weapon = (attachments: WeaponAim["attachments"], drawn = true, holder: Partial<HolderState> = {}): WeaponAim => ({
  x: 0,
  y: 1.6,
  z: 0,
  yaw: 0,
  pitch: 0,
  attachments,
  moving: false,
  airborne: false,
  aiming: false,
  ...holder,
  locate: (part, out) => (drawn ? out.set(part === "laser" ? -0.1 : 0.1, 1.3, -1) : null),
})

/** A world where every ray meets the ground `at` metres away, and no zombie; written into the result given. */
const ground = (at: number): AimWorld => ({
  rayWorld: (_ox, _oy, _oz, _dx, _dy, _dz, max) => (max >= at ? { t: at, col: null, ground: true } : null),
  rayEnemies: () => null,
})

const BEAM = 0.014
const view = () => new AttachmentEffectsView(2)
const shown = (mesh: THREE.Object3D) => mesh instanceof THREE.Mesh && mesh.visible

describe("the devices of the attachments in a run", () => {
  it("draw nothing without a laser or a lamp mounted, and keep the light off", () => {
    const effects = view()

    effects.update(
      [
        weapon({}),
        weapon({ muzzle: "suppressor" }),
      ],
      2,
      0,
      ground(10),
      [],
    )

    expect(effects.group.children.filter(shown)).toEqual([])
    expect((effects.group.children.find((child) => child instanceof THREE.SpotLight) as THREE.SpotLight).intensity).toBe(0)
    effects.dispose()
  })

  it("stretch a beam from the laser to where the shot lands, with its glow there", () => {
    const effects = view()
    const [beam, glow] = effects.group.children as THREE.Mesh[]

    effects.update([weapon({ side: "laser" })], 1, 0, ground(10), [])

    const land = new THREE.Vector3(0, 1.6, -10)
    expect(beam!.visible && glow!.visible).toBe(true)
    expect(beam!.scale.x).toBeCloseTo(BEAM, 6)
    expect(beam!.scale.z).toBeCloseTo(land.distanceTo(new THREE.Vector3(-0.1, 1.3, -1)), 6)
    expect(
      beam!.position.distanceTo(
        land
          .clone()
          .add(new THREE.Vector3(-0.1, 1.3, -1))
          .multiplyScalar(0.5),
      ),
    ).toBeLessThan(1e-6)
    // The beam's length runs from the device towards where the shot lands.
    const along = new THREE.Vector3(0, 0, 1).applyQuaternion(beam!.quaternion)
    expect(
      along.distanceTo(
        land
          .clone()
          .sub(new THREE.Vector3(-0.1, 1.3, -1))
          .normalize(),
      ),
    ).toBeLessThan(1e-6)
    expect(glow!.position.distanceTo(land)).toBeLessThan(1e-6)
    effects.dispose()
  })

  it("light the scene from the lamp of the player's own weapon alone, and show a cone from every lamp, stopped where the light would", () => {
    const effects = view()
    const light = effects.group.children.find((child) => child instanceof THREE.SpotLight) as THREE.SpotLight
    const cones = effects.group.children.filter((child) => child instanceof THREE.Mesh && child.geometry.type === "ConeGeometry") as THREE.Mesh[]

    effects.update(
      [
        weapon({ side: "tactical-light" }),
        weapon({ side: "tactical-light" }),
      ],
      2,
      0,
      ground(4),
      [],
    )

    expect(light.intensity).toBeGreaterThan(0)
    expect(light.position.toArray()).toEqual([0.1, 1.3, -1])
    expect(light.target.position.z).toBeCloseTo(-4, 6)
    // Both cones show; neither reaches past the ground the aim meets at 4 metres.
    expect(cones.map(shown)).toEqual([true, true])
    for (const cone of cones) {
      expect(cone.scale.z).toBeLessThanOrEqual(4.000001)
      expect(cone.scale.x).toBeCloseTo(cone.scale.z * 0.36, 6)
    }

    // A teammate's lamp alone lights nothing: one light, the player's own.
    effects.update(
      [
        weapon({}),
        weapon({ side: "tactical-light" }),
      ],
      2,
      0,
      ground(4),
      [],
    )
    expect(light.intensity).toBe(0)
    expect(cones.map(shown)).toEqual([false, true])
    effects.dispose()
  })

  it("draw as far as the laser seeks where the aim meets nothing, and nothing from a weapon not shown", () => {
    const effects = view()
    const [beam, glow] = effects.group.children as THREE.Mesh[]

    effects.update([weapon({ side: "laser" })], 1, 0, null, [])
    expect(glow!.position.z).toBeCloseTo(-90, 6)

    effects.update([weapon({ side: "laser" }, false)], 1, 0, ground(10), [])
    expect(beam!.visible).toBe(false)
    effects.dispose()
  })

  it("show the line of a laser from a standstill alone: off with its glow while its holder moves, back when they stand again", () => {
    const effects = view()
    const [beam, glow, cone] = effects.group.children as THREE.Mesh[]

    effects.update([weapon({ side: "laser" })], 1, 0, ground(10), [])
    expect([beam!.visible, glow!.visible]).toEqual([true, true])

    // Its holder walks: the line and its glow go off at once.
    effects.update([weapon({ side: "laser" }, true, { moving: true })], 1, 0, ground(10), [])
    expect([beam!.visible, glow!.visible]).toEqual([false, false])

    // Aiming while moving keeps it off; standing again, aiming or not, brings it back where the shot lands.
    effects.update([weapon({ side: "laser" }, true, { moving: true, aiming: true })], 1, 0, ground(10), [])
    expect([beam!.visible, glow!.visible]).toEqual([false, false])
    effects.update([weapon({ side: "laser" }, true, { aiming: true })], 1, 0, ground(10), [])
    expect([beam!.visible, glow!.visible]).toEqual([true, true])
    expect(glow!.position.z).toBeCloseTo(-10, 6)

    // A jump, no key held: off the ground, off too.
    effects.update([weapon({ side: "laser" }, true, { airborne: true })], 1, 0, ground(10), [])
    expect([beam!.visible, glow!.visible]).toEqual([false, false])

    // A lamp mounted in its place shows its cone alone: the line the laser showed is gone.
    effects.update([weapon({ side: "tactical-light" })], 1, 0, ground(10), [])
    expect([beam!.visible, glow!.visible, cone!.visible]).toEqual([false, false, true])
    effects.dispose()
  })

  it("hide what a weapon showed once its attachment is gone or its holder left", () => {
    const effects = view()
    const meshes = effects.group.children.filter((child) => child instanceof THREE.Mesh) as THREE.Mesh[]

    effects.update(
      [
        weapon({ side: "laser" }),
        weapon({ side: "tactical-light" }),
      ],
      2,
      0,
      ground(10),
      [],
    )
    expect(meshes.filter(shown).length).toBeGreaterThan(0)

    effects.update([weapon({})], 1, 0, ground(10), [])
    expect(meshes.filter(shown)).toEqual([])
    effects.dispose()
  })

  it("free what it made, its light with it", () => {
    const effects = view()
    const light = effects.group.children.find((child) => child instanceof THREE.SpotLight) as THREE.SpotLight
    const meshes = effects.group.children.filter((child) => child instanceof THREE.Mesh) as THREE.Mesh[]
    const freed = [light, ...new Set(meshes.flatMap((mesh) => [mesh.geometry, mesh.material]))].map((owned) =>
      vi.spyOn(owned as THREE.BufferGeometry, "dispose"),
    )

    effects.dispose()

    for (const spy of freed) expect(spy).toHaveBeenCalledTimes(1)
  })
})

describe("the line of a laser", () => {
  const still: HolderState = { moving: false, airborne: false, aiming: false }

  it("shows from a standstill alone, as a real one does: off as soon as its holder moves, back when they stand again, aiming or not", () => {
    // Still: shown.
    expect(laserShown(still)).toBe(true)
    // Walking, sprinting, strafing: a movement key held, one state.
    expect(laserShown({ ...still, moving: true })).toBe(false)
    // Back still: shown again.
    expect(laserShown(still)).toBe(true)
    // Aiming while moving: hidden. Aiming while standing changes nothing.
    expect(laserShown({ ...still, moving: true, aiming: true })).toBe(false)
    expect(laserShown({ ...still, aiming: true })).toBe(true)
    // A jump, no key held: off the ground.
    expect(laserShown({ ...still, airborne: true })).toBe(false)
  })
})
