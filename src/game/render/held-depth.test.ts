import * as THREE from "three"
import { expect, it, vi } from "vitest"

import { drawOnTop } from "@/game/render/held-depth"

it("squeezes the depth of what is held, then gives it back", () => {
  const mesh = new THREE.Mesh()
  drawOnTop(new THREE.Group().add(mesh))
  const depthRange = vi.fn()
  const renderer = {
    getContext: () => ({ depthRange }),
  }

  for (const draw of [mesh.onBeforeRender, mesh.onAfterRender]) {
    draw.call(mesh, ...([renderer] as unknown as Parameters<typeof draw>))
  }

  expect(depthRange.mock.calls).toEqual([
    [0, 0.05],
    [0, 1],
  ])
})
