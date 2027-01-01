import { ICON_NAMES, PixelIcon } from "@/components/icons/pixel-icon"
import { KitSection } from "@/features/kit/section"

/** Every icon of the set at its three sizes, its name under: Lucide Pixel, squares on a 24 x 24 grid, sized in units. */
export const KitIcons = () => (
  <KitSection title="Icônes" subtitle={`${ICON_NAMES.length} icônes Lucide Pixel, des carrés sur une grille de 24 × 24, à 16, 48 et 96 unités.`}>
    <ul className="grid grid-cols-4 gap-12">
      {ICON_NAMES.map((name) => (
        <li key={name} className="px-block flex flex-col items-center gap-10 p-12 [--px-fill:var(--color-bg)] [--px-line:var(--color-line)] px-notch">
          <div className="flex items-center gap-12 text-text">
            <PixelIcon name={name} />
            <PixelIcon name={name} className="size-[calc(48*var(--ui-unit))] text-siege" />
            <PixelIcon name={name} className="size-[calc(96*var(--ui-unit))] text-roy" />
          </div>
          <span className="font-mono text-2xs text-text-faint">{name}</span>
        </li>
      ))}
    </ul>
  </KitSection>
)
