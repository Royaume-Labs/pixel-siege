import * as THREE from "three"
import { describe, expect, it, vi } from "vitest"
import type { AttachmentMount } from "@/game/weapons/attachments"

/** The MP5 as the tool writes the catalogue: a magazine part on its bone, a suppressor that hides the muzzle, the sights and the stock on the weapon. */
vi.mock("@/game/data/attachment-models.json", () => ({
  default: {
    palette: {},
    weapons: {
      mp5: {
        parts: {
          magazine: {
            at: [0, 0.165625, 0.0375],
            turn: [0, 0, 0, 1],
            on: "mag",
            mount: "magazine",
          },
          muzzle: {
            at: [0, 0.134375, -0.5125],
            turn: [0, 0, 0, 1],
            on: "weapon",
            mount: "muzzle",
          },
          sights: {
            at: [0, 0.1875, 0.01875],
            turn: [0, 0, 0, 1],
            on: "weapon",
            mount: "sight",
          },
          stock: {
            at: [0, 0.121875, 0.125],
            turn: [0, 0, 0, 1],
            on: "weapon",
            mount: "stock",
          },
        },
        attachments: {
          suppressor: {
            at: [0, 0.134375, -0.5125],
            turn: [0, 0, 0, 1],
            on: "weapon",
            hides: ["muzzle"],
          },
        },
      },
    },
  },
}))

const { aimOf, zoomDistance } = await import("@/game/render/showcase-aim")

/** A weapon as `heldWeapon` stands it: a root named `weapon`, the bone `mag` under it where the delivery has it. */
const weapon = () => {
  const root = new THREE.Group()
  root.name = "weapon"
  const mag = new THREE.Group()
  mag.name = "mag"
  mag.position.set(0, -0.109375, -0.18125)
  root.add(mag)
  return { root, mag }
}

/** A cube of 0.2 hung at `at`, marked with its mount as `composeWeapon` marks what it hangs. */
const hung = (mount: AttachmentMount, at: [number, number, number]) => {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2))
  mesh.userData.mount = mount
  mesh.position.set(...at)
  return mesh
}

const close = (vector: THREE.Vector3, x: number, y: number, z: number) => {
  expect(vector.x).toBeCloseTo(x, 6)
  expect(vector.y).toBeCloseTo(y, 6)
  expect(vector.z).toBeCloseTo(z, 6)
}

describe("where a showcase zooms", () => {
  it("aims at the middle of what is hung for the mount on its bone, in the frame of that bone", () => {
    const { root, mag } = weapon()
    mag.add(hung("magazine", [0, 0.065625, 0.0375]))

    const aim = aimOf(root, "smg", "magazine")!

    expect(aim.bone).toBe(mag)
    close(aim.offset, 0, 0.065625, 0.0375)
  })

  it("aims at the mount's own alone where several hang on one bone, and at the fixing point when nothing does", () => {
    const { root } = weapon()
    root.add(hung("sight", [0, 0.1875, 0.01875]))
    root.add(hung("stock", [0, 0.121875, 0.125]))
    root.add(hung("muzzle", [0, 0.134375, -0.6]))

    const muzzle = aimOf(root, "smg", "muzzle")!
    expect(muzzle.bone).toBe(root)
    close(muzzle.offset, 0, 0.134375, -0.6)

    // Nothing hung for the sight once its part is hidden: the point of the catalogue, not the stock beside it.
    root.add(hung("sight", [0, 0.1875, 0.01875]))
    close(aimOf(root, "smg", "stock")!.offset, 0, 0.121875, 0.125)
    root.children.find((child) => child.userData.mount === "sight")!.userData.mount = "underbarrel"
    close(aimOf(root, "smg", "sight")!.offset, 0, 0.1875, 0.01875)

    // The base's own cubes are not aimed at: only what `composeWeapon` hung.
    root.add(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4)))
    close(aimOf(root, "smg", "sight")!.offset, 0, 0.1875, 0.01875)
  })

  it("aims nowhere on a weapon without the mount, without a model redone, or with none asked", () => {
    const { root } = weapon()

    expect(aimOf(root, "smg", "side")).toBeNull()
    expect(aimOf(root, "rifle", "muzzle")).toBeNull()
    expect(aimOf(root, "smg", null)).toBeNull()
  })

  it("stands a third of the weapon away, never nearer than a quarter of its whole distance", () => {
    expect(zoomDistance(1, 2)).toBeCloseTo(1.327, 3)
    expect(zoomDistance(1, 10)).toBe(2.5)
  })
})
