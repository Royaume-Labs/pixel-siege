/** Light and mist of a map, until its sky takes over. */
export interface RendererTheme {
  /** Colour of the sky and of the light that comes from it. */
  sky: number
  fog: number
  /** Density of the exponential fog. */
  fogD: number
  /** Colour then strength of the sun. */
  sun: number
  sunI: number
  /** Strength of the light of the sky. */
  hemi: number
}

export const KINGDOM_THEME: RendererTheme = Object.freeze({
  sky: 0x4c1e2e,
  fog: 0x381a28,
  fogD: 0.0065,
  sun: 0xffc38a,
  sunI: 1.9,
  hemi: 0.85,
})
