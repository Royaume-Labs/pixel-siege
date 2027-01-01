import * as THREE from "three"
import { describe, expect, it } from "vitest"
import { PostProcessing } from "@/game/render/post-processing"

/** A renderer as the composer reads it: its pixel ratio and the viewport it holds, in CSS pixels. */
const createRenderer = (width: number, height: number) =>
  ({
    getPixelRatio: () => 1,
    getSize: (target: THREE.Vector2) => target.set(width, height),
  }) as never

describe("PostProcessing", () => {
  it("composes for the viewport the renderer holds: a composer stood up under a run draws the whole image", () => {
    const post = new PostProcessing(createRenderer(1280, 720), new THREE.Scene(), { bloom: true, samples: 4 })

    // The target the composer is handed is a pixel wide: alone, the whole scene would be composed into it.
    expect(post.size).toEqual({ width: 1280, height: 720 })

    post.setSize(640, 360)
    expect(post.size).toEqual({ width: 640, height: 360 })
    post.dispose()
  })
})
