import { TONE_CLASS, type ColourTone } from "@/components/ui/tone"
import { cn } from "@/lib/cn"

export interface BulletListProps {
  title: string
  items: readonly string[]
  /** The colour of the marks; the text stays that of the page. */
  tone?: ColourTone
  empty?: string
  className?: string
}

/** What a thing does or suffers, a line each under its name: abilities, weaknesses, resistances. */
export const BulletList = ({ title, items, tone = "steel", empty = "Aucune", className }: BulletListProps) => (
  <section className={cn("flex flex-col gap-10", className)}>
    <h3 className="font-pixel text-2xs tracking-[var(--track)] text-text-dim uppercase">{title}</h3>
    {items.length ? (
      <ul className="flex flex-col gap-8">
        {items.map((item) => (
          <li key={item} className="flex gap-10 text-sm leading-relaxed text-text">
            <span aria-hidden className={cn("mt-[calc(5*var(--ui-unit))] size-[calc(6*var(--ui-unit))] shrink-0", TONE_CLASS[tone])} />
            <span className="min-w-0 text-pretty">{item}</span>
          </li>
        ))}
      </ul>
    ) : (
      <p className="text-sm text-text-faint">{empty}</p>
    )}
  </section>
)
