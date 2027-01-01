import { KitSection } from "@/features/kit/section"
import { Kicker } from "@/components/ui/kicker"

const GROUPS: {
  title: string
  names: string[]
}[] = [
  {
    title: "Marque",
    names: ["siege", "siege-bright", "siege-deep", "siege-dark", "roy", "roy-bright", "roy-deep", "roy-ink", "steel", "steel-bright"],
  },
  {
    title: "Surfaces",
    names: ["void", "bg", "bg-raised", "bg-overlay", "bg-hover", "bg-active", "plate", "line", "line-strong"],
  },
  {
    title: "Sens",
    names: ["text", "text-dim", "text-faint", "text-on-siege", "success", "info", "warning", "danger"],
  },
  {
    title: "Rareté",
    names: ["rarity-common", "rarity-uncommon", "rarity-rare", "rarity-epic", "rarity-legendary", "rarity-exclusive"],
  },
]

/** The colours as swatches with their token name: the palette the logo set, in the light of the interface. */
export const KitColors = () => (
  <KitSection title="Couleurs" subtitle="Chaque couleur est un jeton : rien n'est écrit hors du thème." columns={4}>
    {GROUPS.map((group) => (
      <div key={group.title} className="flex flex-col gap-12">
        <Kicker>{group.title}</Kicker>
        <ul className="flex flex-col gap-8">
          {group.names.map((name) => (
            <li key={name} className="flex items-center gap-12">
              <span className="size-32 border-2 border-line-strong" style={{ background: `var(--color-${name})` }} />
              <span className="font-mono text-xs text-text">{name}</span>
            </li>
          ))}
        </ul>
      </div>
    ))}
  </KitSection>
)
