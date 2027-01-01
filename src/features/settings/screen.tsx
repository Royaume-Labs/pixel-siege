import { useMemo, useState } from "react"
import type { ScreenComponentProps } from "@/app/router/screen-registry"
import { back } from "@/app/router/navigation"
import { usePlayer } from "@/app/providers/player-provider"
import { SETTINGS_CATEGORIES } from "@/data/settings"
import type { SettingSection } from "@/types/settings"
import { Screen } from "@/components/layout/screen"
import { ScreenHeading } from "@/components/layout/screen-heading"
import { Panel } from "@/components/ui/panel"
import { useToast } from "@/components/ui/toast-provider"
import { SettingsCategoryBar } from "@/features/settings/category-bar"
import { SettingsSections, type SettingsGroup } from "@/features/settings/sections"

/** A name looked for, without its accents or its case. */
const fold = (text: string) =>
  text
    .trim()
    .toLocaleLowerCase("fr")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")

/** The sections where a setting is named like `wanted`, among its name and what it means; nothing asked, everything is kept. */
const kept = (sections: readonly SettingSection[], wanted: string): readonly SettingSection[] =>
  sections
    .map((section) => ({
      ...section,
      settings: section.settings.filter((setting) => !wanted || fold(`${setting.label} ${setting.hint ?? ""}`).includes(wanted)),
    }))
    .filter((section) => section.settings.length > 0)

/** The settings: the categories on the left, a search that crosses them, the settings of one on the right, a part a block. */
export const SettingsScreen = (_props: ScreenComponentProps) => {
  const player = usePlayer()
  const { toast } = useToast()
  const [selected, setSelected] = useState(SETTINGS_CATEGORIES[0]?.id ?? "")
  const [search, setSearch] = useState("")
  const wanted = fold(search)
  const category = SETTINGS_CATEGORIES.find((entry) => entry.id === selected) ?? SETTINGS_CATEGORIES[0]!

  const groups = useMemo<readonly SettingsGroup[]>(
    () =>
      wanted
        ? SETTINGS_CATEGORIES.map((entry) => ({ label: entry.label, sections: kept(entry.sections, wanted) }))
        : [{ label: "", sections: kept(category.sections, "") }],
    [wanted, category],
  )
  const shown = groups.reduce((total, group) => total + group.sections.reduce((count, section) => count + section.settings.length, 0), 0)

  return (
    <Screen label="Paramètres" padding="none" className="px-32 pt-24 pb-16">
      <ScreenHeading
        onBack={back}
        backLabel="Retour"
        label="Paramètres"
        title={wanted ? "Recherche" : category.label}
        subtitle={wanted ? `${shown} réglage${shown > 1 ? "s" : ""} pour « ${search.trim()} »` : category.description}
      />
      <div className="grid min-h-0 flex-1 grid-cols-[calc(280*var(--ui-unit))_minmax(0,1fr)] grid-rows-[minmax(0,1fr)] gap-24">
        <SettingsCategoryBar
          categories={SETTINGS_CATEGORIES}
          selected={category.id}
          onSelect={(id) => {
            setSelected(id)
            setSearch("")
          }}
          search={search}
          onSearch={setSearch}
          onDefaults={() => {
            player.resetSettings(category.id)
            toast({ kicker: "Paramètres", title: "Valeurs par défaut", detail: category.label, icon: "rotate" })
          }}
        />
        <Panel variant="raised" texture="dither" padding="none" className="flex min-h-0 flex-col overflow-hidden">
          <SettingsSections groups={groups} />
        </Panel>
      </div>
    </Screen>
  )
}
