export interface Tone {
  top: string
  front: string
  side: string
  back: string
}

/** The four faces of a voxel, lit the way the game lights its models: a flat light, two tones, no gradient. */
export const STEEL: Tone = { top: "#f7f1f3", front: "#cfc2c9", side: "#948690", back: "#71646d" }
export const DARK: Tone = { top: "#5a4b53", front: "#3a2b33", side: "#2a1d24", back: "#1d1218" }
export const SIEGE: Tone = { top: "#ff3b47", front: "#f02030", side: "#a00d1a", back: "#7a0a13" }
export const VOID: Tone = { top: "#070204", front: "#070204", side: "#070204", back: "#070204" }
