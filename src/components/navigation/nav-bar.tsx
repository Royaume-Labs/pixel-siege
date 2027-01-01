import { useRef, type KeyboardEvent, type MouseEvent } from "react"
import { PixelIcon, type IconName } from "@/components/icons/pixel-icon"
import { cn } from "@/lib/cn"

export interface NavItem {
  id: string
  /** The address of the screen the entry goes to. */
  href: string
  label: string
  icon?: IconName
  badge?: number
}

export interface NavBarProps {
  items: readonly NavItem[]
  active: string
  label: string
  onSelect: (id: string) => void
  className?: string
}

/** The main navigation along the top: one entry a screen, the one reached in the accent; the arrows of the keyboard go from one to the next. */
export const NavBar = ({ items, active, label, onSelect, className }: NavBarProps) => {
  const refs = useRef(new Map<string, HTMLAnchorElement>())

  const setRef = (id: string) => (node: HTMLAnchorElement | null) => {
    if (node) refs.current.set(id, node)
    else refs.current.delete(id)
  }

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const index = items.findIndex((item) => item.id === active)
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0
    if (step === 0) return
    event.preventDefault()
    const next = items[(index + step + items.length) % items.length]
    if (!next) return
    onSelect(next.id)
    refs.current.get(next.id)?.focus()
  }

  const onClick = (id: string) => (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault()
    onSelect(id)
  }

  return (
    <nav aria-label={label} className={cn("flex h-full items-stretch", className)} onKeyDown={onKeyDown}>
      {items.map((item) => {
        const current = item.id === active
        return (
          <a
            key={item.id}
            href={item.href}
            ref={setRef(item.id)}
            aria-current={current ? "page" : undefined}
            onClick={onClick(item.id)}
            className={cn(
              "group relative flex h-full items-center gap-8 px-12 font-display text-md tracking-[0.08em] whitespace-nowrap text-text-dim uppercase transition-colors hover:text-text aria-current:text-siege-bright",
              "focus-visible:outline-2 focus-visible:outline-offset-[-4px]",
            )}
          >
            {item.icon ? <PixelIcon name={item.icon} className={cn("opacity-50", current && "text-siege opacity-100")} /> : null}
            {item.label}
            {item.badge ? (
              <span className="font-pixel text-2xs leading-none text-siege" aria-label={`${item.badge} non lu(s)`}>
                {item.badge}
              </span>
            ) : null}
          </a>
        )
      })}
    </nav>
  )
}
