import type { GpuInfo } from "@/game/render/gpu-tier"

/** What the game read of its machine, told once by the page: a context of the screen's own would cost one more. */
let found: GpuInfo = { renderer: "", tier: "medium" }

/** The page tells what the game read of the machine, for the settings screen to advise a quality. */
export const tellGpu = (gpu: GpuInfo) => void (found = gpu)

/** The machine as the game knows it; nothing told, the middle tier, where a machine one knows nothing about runs best. */
export const machineGpu = (): GpuInfo => found
