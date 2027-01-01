import { useState } from "react"
import type { ScreenComponentProps } from "@/app/router/screen-registry"
import { usePlayer } from "@/app/providers/player-provider"
import { back } from "@/app/router/navigation"
import { CURRENT_VERSION, RELEASES } from "@/data/releases"
import type { Release, ReleaseSectionKind } from "@/types/releases"
import { formatLongDate } from "@/lib/format"
import { Screen } from "@/components/layout/screen"
import { ScreenHeading } from "@/components/layout/screen-heading"
import { Badge } from "@/components/ui/badge"
import { BulletList } from "@/components/ui/bullet-list"
import { Kicker } from "@/components/ui/kicker"
import { Panel } from "@/components/ui/panel"
import type { ColourTone } from "@/components/ui/tone"
import { cn } from "@/lib/cn"

const TONE: Readonly<Record<ReleaseSectionKind, ColourTone>> = { highlights: "roy", features: "siege", fixes: "steel", balance: "info" }

const ROW =
  "px-block px-notch px-focus flex w-full shrink-0 cursor-pointer flex-col gap-4 px-14 py-10 text-left transition-colors [--px-fill:transparent] [--px-line:transparent] hover:[--px-fill:var(--color-bg-hover)] aria-current:[--px-fill:var(--color-bg-overlay)] aria-current:[--px-line:var(--color-siege)]"

/** One release: its number, its date, and what it brought, a rubric a block. */
const Release = ({ release, current }: { release: Release; current: boolean }) => (
  <article className="flex flex-col gap-16">
    <div className="flex flex-col gap-6">
      <Kicker tone={current ? "siege" : "steel"}>{formatLongDate(release.date)}</Kicker>
      <div className="flex items-center gap-16">
        <h2 className="font-display text-4xl leading-none tracking-[var(--track-tight)] text-text uppercase">Version {release.version}</h2>
        {current ? (
          <Badge tone="siege" look="outline">
            Version en cours
          </Badge>
        ) : null}
      </div>
    </div>
    <div className="grid grid-cols-2 gap-x-32 gap-y-20">
      {/* The changelog holds several rubrics of one kind: each is its own block. */}
      {release.sections.map((section, at) => (
        <BulletList
          key={at}
          title={section.title}
          items={section.bullets}
          tone={TONE[section.kind]}
          className={cn(section.kind === "highlights" && "col-span-2")}
        />
      ))}
    </div>
  </article>
)

/** The notes of every version, the one in course first: the versions on the left, what each brought on the right. */
export const UpdatesScreen = (_props: ScreenComponentProps) => {
  const player = usePlayer()
  const [at, setAt] = useState(0)
  const release = RELEASES[at] ?? RELEASES[0]!
  return (
    <Screen label="Mises à jour" padding="none" className="px-32 pt-24 pb-16">
      <ScreenHeading
        onBack={back}
        backLabel="Retour"
        label="Mises à jour"
        title="Notes de versions"
        subtitle={`Ce que chaque version a changé. La version en cours est la ${CURRENT_VERSION}.`}
      />
      <div className="grid min-h-0 flex-1 grid-cols-[calc(300*var(--ui-unit))_minmax(0,1fr)] grid-rows-[minmax(0,1fr)] gap-24">
        <Panel variant="raised" texture="dither" padding="sm" className="scroll-quiet flex min-h-0 flex-col gap-4 overflow-y-auto">
          {RELEASES.map((entry, index) => (
            <button
              key={entry.version}
              type="button"
              aria-current={index === at ? "true" : undefined}
              onClick={() => {
                setAt(index)
                // Opening the notes reads the notice of the release.
                for (const notice of player.notifications) if (notice.kind === "release") player.markRead(notice.id)
              }}
              className={ROW}
            >
              <span className="flex items-center justify-between gap-8">
                <span className="font-display text-lg leading-none tracking-[var(--track-tight)] text-text uppercase">v{entry.version}</span>
                {entry.version === CURRENT_VERSION ? (
                  <Badge tone="siege" look="outline">
                    En cours
                  </Badge>
                ) : null}
              </span>
              <span className="font-mono text-2xs text-text-faint">{formatLongDate(entry.date)}</span>
            </button>
          ))}
        </Panel>
        <Panel variant="raised" texture="dither" padding="none" className="min-h-0 overflow-hidden">
          <div className="scroll-quiet size-full overflow-y-auto p-28" key={release.version}>
            <Release release={release} current={release.version === CURRENT_VERSION} />
          </div>
        </Panel>
      </div>
    </Screen>
  )
}
