export type ReleaseSectionKind = "highlights" | "features" | "fixes" | "balance"

export interface ReleaseSection {
  kind: ReleaseSectionKind
  title: string
  bullets: readonly string[]
}

export interface Release {
  version: string
  date: string
  sections: readonly ReleaseSection[]
}

export type DifficultyId = "easy" | "normal" | "hard" | "nightmare"

export interface Difficulty {
  id: DifficultyId
  label: string
  brief: string
  level: number
  scoreMul: number
  start: readonly string[]
}
