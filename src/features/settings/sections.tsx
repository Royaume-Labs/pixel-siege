import { useEffect, useId, useRef } from "react"
import type { SettingSection } from "@/types/settings"
import { Divider } from "@/components/ui/divider"
import { EmptyState } from "@/components/ui/empty-state"
import { Panel } from "@/components/ui/panel"
import { SettingRow } from "@/features/settings/setting-row"

/** Sections shown under one name: a category of the search, or nothing for the sections of the screen itself. */
export interface SettingsGroup {
  label: string
  sections: readonly SettingSection[]
}

export interface SettingsSectionsProps {
  groups: readonly SettingsGroup[]
}

/** The settings of the screen, a part a block: its name above, a row a setting. */
export const SettingsSections = ({ groups }: SettingsSectionsProps) => {
  const scroll = useRef<HTMLDivElement>(null)
  // Another category, another search: the settings are read from their first line.
  useEffect(() => {
    scroll.current?.scrollTo(0, 0)
  }, [groups])

  const empty = groups.every((group) => group.sections.length === 0)
  if (empty) {
    return <EmptyState icon="search" title="Aucun réglage" description="Aucun paramètre ne porte ce nom." className="m-auto" />
  }
  return (
    <div ref={scroll} className="scroll-quiet flex min-h-0 flex-1 flex-col gap-24 overflow-y-auto p-20">
      {groups.map((group) =>
        group.sections.length === 0 ? null : (
          <section key={group.label} className="flex flex-col gap-16">
            {group.label ? <Divider label={group.label} className="mr-8 ml-8" /> : null}
            {group.sections.map((section) => (
              <Section key={section.title} section={section} />
            ))}
          </section>
        ),
      )}
    </div>
  )
}

const Section = ({ section }: { section: SettingSection }) => {
  const name = useId()
  return (
    <section aria-labelledby={name} className="flex flex-col gap-8">
      <h2 id={name} className="font-display text-xl leading-none tracking-[var(--track)] text-text-dim uppercase">
        {section.title}
      </h2>
      <Panel as="div" variant="sunken" padding="none" className="scroll-quiet">
        <ul className="divide-y-2 divide-line">
          {section.settings.map((setting) => (
            <SettingRow key={setting.id} setting={setting} />
          ))}
        </ul>
      </Panel>
    </section>
  )
}
