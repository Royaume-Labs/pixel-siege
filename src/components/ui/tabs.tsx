import { Tabs as BaseTabs } from "@base-ui/react/tabs"
import { PixelIcon, type IconName } from "@/components/icons/pixel-icon"
import { cn } from "@/lib/cn"

export interface TabItem {
  value: string
  label: React.ReactNode
  icon?: IconName
  disabled?: boolean
  badge?: React.ReactNode
  className?: string
}

export interface TabsProps {
  value: string
  onValueChange: (value: string) => void
  items: readonly TabItem[]
  look?: "bar" | "rail" | "blocks"
  label: string
  className?: string
}

const LOOKS = { bar: "relative flex gap-8", rail: "flex flex-col gap-6", blocks: "flex gap-6" }

const TABS = {
  bar: "group relative flex h-44 items-center gap-8 px-12 font-display text-lg uppercase tracking-[var(--track)] text-text-dim transition-colors hover:text-text data-active:text-text",
  rail: "group relative flex h-52 w-full items-center gap-12 px-16 text-left font-display text-lg uppercase tracking-[0.06em] text-text-dim transition-colors hover:text-text data-active:text-text",
  blocks:
    "px-block px-notch px-focus flex h-36 items-center gap-8 px-16 text-sm font-semibold text-text-dim transition-colors [--px-fill:var(--color-bg)] [--px-line:var(--color-line)] hover:[--px-line:var(--color-steel)] data-active:[--px-fill:var(--color-siege)] data-active:[--px-line:var(--color-siege-bright)] data-active:text-text-on-siege",
}

/** Tabs of one look among three: the bar of a page, the rail of a column, the blocks of a choice. */
export const Tabs = ({ value, onValueChange, items, look = "bar", label, className }: TabsProps) => (
  <BaseTabs.Root value={value} onValueChange={(next) => onValueChange(String(next))} orientation={look === "rail" ? "vertical" : "horizontal"}>
    <BaseTabs.List className={cn(LOOKS[look], className)} aria-label={label}>
      {items.map((item) => (
        <BaseTabs.Tab
          key={item.value}
          value={item.value}
          disabled={item.disabled}
          className={cn(TABS[look], "data-disabled:cursor-not-allowed data-disabled:text-text-faint data-disabled:hover:text-text-faint", item.className)}
        >
          {look === "rail" ? (
            <span
              aria-hidden
              className="absolute top-0 left-0 h-full w-[3px] scale-y-0 bg-siege transition-transform duration-[var(--duration-fast)] ease-out group-data-active:scale-y-100"
            />
          ) : null}
          {item.icon ? (
            <PixelIcon
              name={item.icon}
              className={cn("opacity-60 group-hover:opacity-100 group-data-active:opacity-100", look !== "rail" && "group-data-active:text-siege")}
            />
          ) : null}
          {item.label}
          {item.badge}
        </BaseTabs.Tab>
      ))}
    </BaseTabs.List>
  </BaseTabs.Root>
)

export interface TabPanelProps {
  value: string
  children: React.ReactNode
  className?: string
}

export const TabPanel = ({ value, children, className }: TabPanelProps) => (
  <BaseTabs.Panel value={value} className={cn("outline-none", className)}>
    {children}
  </BaseTabs.Panel>
)
