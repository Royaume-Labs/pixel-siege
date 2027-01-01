import type { IconName } from "@/components/icons/pixel-icon"

/** What a setting holds: a choice, a figure, a yes or no, or the keys of a binding. */
export type SettingValue = string | number | boolean | readonly string[]

interface SettingBase {
  id: string
  label: string
  hint?: string
}

export interface ToggleSetting extends SettingBase {
  kind: "toggle"
  default: boolean
}

export interface RangeSetting extends SettingBase {
  kind: "range"
  default: number
  min: number
  max: number
  step: number
  /** The figure as the player reads it. */
  format: (value: number) => string
}

export interface SettingOption {
  value: string
  label: string
  /** A colour the choice stands for, shown beside its name. */
  swatch?: string
}

export interface ChoiceSetting extends SettingBase {
  kind: "choice"
  default: string
  options: readonly SettingOption[]
}

export interface KeysSetting extends SettingBase {
  kind: "keys"
  default: readonly string[]
}

/** What the player owns, back to zero: asked for, never done by a click alone. */
export interface ResetSetting extends SettingBase {
  kind: "reset"
  action: "progress"
}

/** A setting that holds a value. */
export type ValuedSetting = ToggleSetting | RangeSetting | ChoiceSetting | KeysSetting
export type Setting = ValuedSetting | ResetSetting

export interface SettingSection {
  title: string
  settings: readonly Setting[]
}

export interface SettingCategory {
  id: string
  label: string
  icon: IconName
  description: string
  sections: readonly SettingSection[]
}

/** Every setting by id: what the game and the interface read. */
export type Settings = Readonly<Record<string, SettingValue>>
