import type { ReactNode } from "react"
import type { IconName } from "@/components/icons/pixel-icon"

export interface MenuEntry {
  id: string
  label: ReactNode
  description?: ReactNode
  icon?: IconName
  shortcut?: ReactNode
  onSelect?: () => void
  disabled?: boolean
  danger?: boolean
}

export type MenuLine = {
  type: "entry"
  entry: MenuEntry
} | { type: "separator" } | {
  type: "label"
  label: ReactNode
}

export const entry = (entry: MenuEntry): MenuLine => ({ type: "entry", entry })
export const separator = (): MenuLine => ({ type: "separator" })
export const groupLabel = (label: ReactNode): MenuLine => ({ type: "label", label })
