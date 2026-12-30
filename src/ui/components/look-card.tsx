/*
 * What is said of a look on the right of a tab: its category, its picture,
 * its name, its rarity, then « Équipé » or the way to wear it, last. Nothing
 * is decided here.
 */
import type { CSSProperties, ReactNode } from "react"
import { Button } from "@/ui/components/button"
import { Panel } from "@/ui/components/panel"

export interface LookCardProps {
  /** The category of the look, said over its name. */
  heading: string
  name: string
  rarity?: {
    name: string
    color: string
  }
  /** The picture of the look; `fallback` stands in without one. */
  picture?: string | null
  fallback?: ReactNode
  /** Whether it is the one worn: said so, and no way to wear it again. */
  worn: boolean
  onWear?: () => void
}

const FIGURES = "font-mono text-[calc(12*var(--ui-unit))] tracking-[var(--track-wide)] uppercase"

export const LookCard = ({ heading, name, rarity, picture, fallback, worn, onWear }: LookCardProps) => (
  <Panel className="flex flex-col gap-1 pt-8 pr-14 pb-10 pl-14" style={(rarity ? { "--rarity": rarity.color } : {}) as CSSProperties} aria-label="Apparence">
    <p className={`m-0 ${FIGURES} text-accent`}>{heading}</p>
    <span className="mt-1 flex aspect-[320/147] w-full items-center justify-center">
      {picture ? <img src={picture} alt="" className="block max-h-full max-w-full object-contain [image-rendering:pixelated]" /> : fallback}
    </span>
    <p className="m-0 text-[calc(28*var(--ui-unit))] leading-tight font-bold tracking-[var(--track)] text-text uppercase">{name}</p>
    {rarity && <b className={`text-[calc(14*var(--ui-unit))] font-bold text-(--rarity)`}>{rarity.name}</b>}
    <div className="mt-auto">
      {worn ? (
        <p className={`m-0 ${FIGURES} text-accent`}>Équipé</p>
      ) : (
        <Button variant="primary" className="w-full" onClick={onWear}>
          ÉQUIPER
        </Button>
      )}
    </div>
  </Panel>
)
