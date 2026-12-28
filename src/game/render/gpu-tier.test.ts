import { describe, expect, it } from "vitest"
import { readGpu, tierOf } from "@/game/render/gpu-tier"

describe("the tier of a machine", () => {
  it("reads a card of its own as the highest tier", () => {
    expect(tierOf("ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11 vs_5_0 ps_5_0)")).toBe("high")
    expect(tierOf("ANGLE (AMD, AMD Radeon RX 6700 XT Direct3D11 vs_5_0 ps_5_0)")).toBe("high")
    expect(tierOf("Intel(R) Arc(TM) A770 Graphics (32GB)")).toBe("high")
    expect(tierOf("Apple M2 Pro")).toBe("high")
  })

  it("reads the unit of a laptop processor as the middle tier, and a phone's as the lowest", () => {
    expect(tierOf("ANGLE (Intel, Intel(R) Iris(R) Xe Graphics Direct3D11 vs_5_0 ps_5_0)")).toBe("medium")
    expect(tierOf("ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11 vs_5_0 ps_5_0)")).toBe("medium")
    expect(tierOf("ANGLE (AMD, AMD Radeon(TM) Graphics Direct3D11 vs_5_0 ps_5_0)")).toBe("medium")
    expect(tierOf("ANGLE (Qualcomm, Adreno (TM) 740)")).toBe("low")
    expect(tierOf("Apple GPU")).toBe("medium")
  })

  it("reads a renderer drawn by the processor alone as the lowest tier, and says nothing more of it", () => {
    expect(tierOf("ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)))")).toBe("low")
  })

  it("gives a machine with two cores or less one tier less, and an unknown renderer the middle one", () => {
    expect(tierOf("ANGLE (NVIDIA, NVIDIA GeForce RTX 3060)", 2)).toBe("medium")
    expect(tierOf("ANGLE (Intel, Intel(R) Iris(R) Xe Graphics)", 2)).toBe("low")
    expect(tierOf("Mystery Graphics 3000")).toBe("medium")
    expect(tierOf("")).toBe("medium")
  })

  it("reads the name of the renderer behind a context, as its driver writes it", () => {
    const debug = { UNMASKED_RENDERER_WEBGL: 0x9246 }
    const gl = {
      getExtension: () => debug,
      getParameter: (parameter: number) => (parameter === 0x9246 ? "Intel(R) UHD Graphics 620" : "WebKit WebGL"),
    } as unknown as WebGLRenderingContext

    expect(readGpu(gl, 8)).toEqual({ renderer: "Intel(R) UHD Graphics 620", tier: "medium" })
    expect(readGpu(null)).toEqual({ renderer: "", tier: "medium" })

    // Without the extension, the name is the one every browser gives.
    const plain = {
      getExtension: () => null,
      getParameter: () => "WebKit WebGL",
    } as unknown as WebGLRenderingContext
    expect(readGpu(plain).renderer).toBe("WebKit WebGL")
  })
})
