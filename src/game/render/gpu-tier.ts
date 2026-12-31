/*
 * What machine the game runs on, as WebGL tells it: the name of the renderer
 * behind the context, and the tier of quality it bears. Nothing here creates
 * a context: the game reads its own, and a player may always choose otherwise.
 */

export type QualityTier = "high" | "medium" | "low"

export interface GpuInfo {
  /** Name of the renderer as its driver writes it, empty where it is not told. */
  renderer: string
  tier: QualityTier
}

/** Drawn by the processor alone: no graphics card at all. */
const SOFTWARE = /swiftshader|llvmpipe|softpipe|software|basic render|offscreen/i
/** A card of its own, or the unit of a recent desktop processor. */
const DISCRETE = /nvidia|geforce|quadro|\brtx\b|\bgtx\b|\bgt \d|\bgt[0-9]{3}\b|radeon rx|radeon pro|\brx \d|\br9\b|\br7\b|intel\(r\) arc/i
/** The chip of an Apple machine: enough for the whole game. */
const APPLE = /apple m\d|apple m[1-9] (pro|max|ultra)/i
/** A unit on a laptop processor. */
const INTEGRATED = /intel|hd graphics|uhd|iris|radeon\(tm\) graphics|radeon graphics|vega|ryzen|apple/i
/** A phone's, or a tablet's. */
const PHONE = /mali|adreno|powervr/i

/** One tier lower than `tier`. */
const below = (tier: QualityTier): QualityTier => (tier === "high" ? "medium" : "low")

/**
 * The tier a renderer bears, from what its name says of it. A name that says
 * nothing gets the middle tier: it is where a machine one knows nothing about
 * runs best. A machine with two cores or less goes one tier down, whatever
 * its graphics: the game's frames are made there too.
 */
export function tierOf(renderer: string, cores = 8): QualityTier {
  const name = renderer.toLowerCase()
  let tier: QualityTier = "medium"

  if (SOFTWARE.test(name)) tier = "low"
  else if (DISCRETE.test(name) || APPLE.test(name)) tier = "high"
  else if (PHONE.test(name)) tier = "low"
  else if (INTEGRATED.test(name)) tier = "medium"

  if (cores <= 2 && tier !== "low") tier = below(tier)
  return tier
}

/** The name of the renderer behind a context, as the driver writes it. */
function nameOf(gl: WebGLRenderingContext | WebGL2RenderingContext) {
  const debug = gl.getExtension("WEBGL_debug_renderer_info")

  try {
    return String((debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)) ?? "")
  } catch {
    return ""
  }
}

/** What the context of the game says of its machine. */
export function readGpu(gl: WebGLRenderingContext | WebGL2RenderingContext | null, cores = 8): GpuInfo {
  const renderer = gl ? nameOf(gl) : ""

  return {
    renderer,
    tier: tierOf(renderer, cores),
  }
}
