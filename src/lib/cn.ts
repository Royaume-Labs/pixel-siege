export type ClassValue = string | false | null | undefined | readonly ClassValue[] | Readonly<Record<string, boolean | null | undefined>>

const flatten = (value: ClassValue): readonly string[] => {
  if (!value) return []
  if (typeof value === "string") return [value]
  if (Array.isArray(value)) return value.flatMap(flatten)
  return Object.entries(value)
    .filter(([, on]) => on)
    .map(([name]) => name)
}

export const cn = (...values: readonly ClassValue[]): string => values.flatMap(flatten).filter(Boolean).join(" ")
