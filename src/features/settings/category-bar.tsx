import type { SettingCategory } from "@/types/settings"
import { settingsOfCategory } from "@/data/settings"
import { PixelIcon } from "@/components/icons/pixel-icon"
import { Button } from "@/components/ui/button"
import { Panel } from "@/components/ui/panel"
import { TextField } from "@/components/ui/text-field"

export interface SettingsCategoryBarProps {
  categories: readonly SettingCategory[]
  selected: string
  onSelect: (id: string) => void
  search: string
  onSearch: (query: string) => void
  onDefaults: () => void
}

const ROW =
  "px-block px-focus flex w-full shrink-0 cursor-pointer items-center gap-10 px-12 py-10 text-left text-text-dim transition-colors [--px-fill:transparent] [--px-line:transparent] hover:text-text hover:[--px-fill:var(--color-bg-hover)] aria-current:[--px-fill:var(--color-bg-overlay)] aria-current:[--px-line:var(--color-siege)] aria-current:text-text"

/** The ways through the settings: a name looked for, the categories, and the way back to what every setting holds by default. */
export const SettingsCategoryBar = ({ categories, selected, onSelect, search, onSearch, onDefaults }: SettingsCategoryBarProps) => (
  <Panel variant="raised" texture="dither" padding="md" className="flex min-h-0 flex-col gap-12">
    <TextField
      type="search"
      look="quiet"
      icon="search"
      aria-label="Rechercher un paramètre"
      placeholder="Rechercher un paramètre"
      value={search}
      onChange={(event) => onSearch(event.currentTarget.value)}
      onClear={() => onSearch("")}
      className="shrink-0"
    />
    <nav aria-label="Catégories de paramètres" className="scroll-quiet flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto">
      {categories.map((category) => (
        <button
          key={category.id}
          type="button"
          aria-current={category.id === selected ? "true" : undefined}
          onClick={() => onSelect(category.id)}
          className={ROW}
        >
          <PixelIcon name={category.icon} className="opacity-60" />
          <span className="flex-1 truncate text-md">{category.label}</span>
          <span className="font-mono text-2xs text-text-faint tabular-nums">{settingsOfCategory(category.id).length}</span>
        </button>
      ))}
    </nav>
    <Button variant="secondary" icon="rotate" className="w-full shrink-0" onClick={onDefaults}>
      Valeurs par défaut
    </Button>
  </Panel>
)
