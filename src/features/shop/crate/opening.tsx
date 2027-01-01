import { useEffect, useMemo, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { useEngine } from "@/engine/port"
import type { CardPlace, CrateCard, CrateRoom } from "@/engine/port"
import { CRATES } from "@/data/shop/crates"
import { crateItemOf } from "@/data/shop/crate/items"
import { crateContents } from "@/data/shop/crate/odds"
import type { CrateDrop, CrateId } from "@/types/shop"
import { RING_LEAD } from "@/engine/three/crate-ring"
import { LootCard } from "@/components/game/loot-card"
import { Button } from "@/components/ui/button"
import { Kicker } from "@/components/ui/kicker"

/** Cards between two drops on the ring, and the cards kept after the last. */
const TRAVEL = 20
const ASIDE = 9

/** The list of what the crate gave stands along the left edge, under the name of the crate: in units of the interface. */
const LIST_LEFT = 32
const LIST_TOP = 84
const LIST_GAP = 8
/** A card of the list by how many the crate gives: the fewer, the bigger. Its width and height repeat the classes, for where a card goes. */
const LIST_CARD: Readonly<
  Record<
    number,
    {
      card: string
      width: number
      height: number
    }
  >
> = {
  1: { card: "h-[calc(273*var(--ui-unit))] w-[calc(208*var(--ui-unit))]", width: 208, height: 273 },
  2: { card: "h-[calc(241*var(--ui-unit))] w-[calc(184*var(--ui-unit))]", width: 184, height: 241 },
  3: { card: "h-[calc(189*var(--ui-unit))] w-[calc(144*var(--ui-unit))]", width: 144, height: 189 },
}

const titled = (name: string) => name.toLowerCase().replace(/(^|\s)\S/g, (letter) => letter.toUpperCase())

/** A draw for the eye alone: the same drops give the same ring, from one frame to the next. */
const visualDraw = (seed: string) => {
  let state = [...seed].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) >>> 0, 7)
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0
    return state / 2 ** 32
  }
}

/** A card of the strip: a drop on its round, or a decoy the crate can give but never will. */
interface RibbonItem {
  drop: CrateDrop
  won: boolean
}

/** The strip of the ring: the drops where their round stops, the others what the crate can give but never will. */
const ribbonOf = (crate: CrateId, drops: readonly CrateDrop[]) => {
  const cards: (RibbonItem | null)[] = Array.from<RibbonItem | null>({ length: TRAVEL * drops.length + ASIDE }).fill(null)
  drops.forEach((drop, at) => {
    cards[TRAVEL * (at + 1)] = { drop, won: true }
  })
  const seen = new Set(drops.map((drop) => `${drop.kind}:${drop.id}`))
  const draw = visualDraw(`${crate}:${[...seen].join(",")}`)
  const pool = crateContents(crate).flatMap((row) =>
    row.items.map((item): CrateDrop => ({ kind: row.kind, id: item.id, rarity: row.rarity, weapon: item.weapon })),
  )
  for (let at = pool.length - 1; at > 0; at -= 1) {
    const other = Math.floor(draw() * (at + 1))
    ;[pool[at], pool[other]] = [pool[other]!, pool[at]!]
  }
  // Nothing more the crate holds: the ring keeps empty places rather than twice the same card.
  return cards.map((card) => {
    if (card) return card
    const next = pool.shift()
    if (!next || seen.has(`${next.kind}:${next.id}`)) return null
    seen.add(`${next.kind}:${next.id}`)
    return { drop: next, won: false }
  })
}

const cardOf = (item: RibbonItem): CrateCard => {
  const { name, kind, picture, layers } = crateItemOf(item.drop)
  return {
    key: `${item.drop.kind}:${item.drop.id}`,
    name,
    kind,
    rarity: item.drop.rarity,
    picture,
    layers: layers ? Object.values(layers) : undefined,
    won: item.won,
  }
}

/** Where the card `at` of the list stands, as the camera of the room frames the canvas: the unit of the interface, in pixels. */
const placeOf = (count: number, at: number): CardPlace => {
  const { width, height } = LIST_CARD[count] ?? LIST_CARD[3]!
  const unit = Math.max(0.8, Math.min(window.innerWidth / 1280, window.innerHeight / 720, 2.4))
  return {
    x: (2 * (LIST_LEFT + width / 2) * unit) / window.innerWidth - 1,
    y: 1 - (2 * (LIST_TOP + at * (height + LIST_GAP) + height / 2) * unit) / window.innerHeight,
    height: (2 * height * unit) / window.innerHeight,
  }
}

type Phase = "falling" | "ready" | "opening" | "sliding"

export interface CrateOpeningProps {
  crate: CrateId
  drops: readonly CrateDrop[]
  onCollect: () => void
}

/**
 * The opening of a crate, over the whole interface: the crate falls into a black room and waits; told to open, it shakes
 * and opens on a beam, and the cards come: a ring around the crate, a round a drop, that only goes forward and stops
 * with what the server drew in front, in red. The card then leaves the ring for the list along the left edge.
 * The cards behind the crate are hidden by it; the other cards are decoys, never given.
 */
export const CrateOpening = ({ crate, drops, onCollect }: CrateOpeningProps) => {
  const { crateRoom } = useEngine()
  const definition = CRATES[crate]
  const canvas = useRef<HTMLCanvasElement>(null)
  const room = useRef<CrateRoom | null>(null)
  const strip = useMemo(() => [
    ...Array.from<CrateCard | null>({ length: RING_LEAD }).fill(null),
    ...ribbonOf(crate, drops).map((item) => (item ? cardOf(item) : null)),
  ], [crate, drops])
  const [phase, setPhase] = useState<Phase>("falling")
  /** The rounds gone: how many drops reached the list. */
  const [round, setRound] = useState(0)
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    root.current?.focus()
  }, [])

  useEffect(() => {
    if (!crateRoom || !canvas.current) {
      setPhase("ready")
      return
    }
    const ask = new AbortController()
    let alive = true
    crateRoom(canvas.current, crate, ask.signal).then(
      (made) => {
        if (!alive) return made.dispose()
        room.current = made
        made.cards(strip)
        void made.settled().then(() => {
          if (alive) setPhase((last) => (last === "falling" ? "ready" : last))
        })
      },
      (error) => {
        if (alive && !ask.signal.aborted) console.error("The room of the crate failed", error)
        if (alive) setPhase("ready")
      },
    )
    return () => {
      alive = false
      ask.abort()
      room.current?.dispose()
      room.current = null
    }
  }, [crateRoom, crate, strip])

  // A round a drop: the lights strike between two, the sign that a bonus item is coming; the ring stops on the drop, and the card leaves for the list.
  useEffect(() => {
    if (phase !== "sliding" || round >= drops.length) return
    let alive = true
    const next = round + 1
    const opening = room.current
    if (!opening) {
      setRound(drops.length)
      return
    }
    if (round > 0) void opening.bonus()
    void opening
      .spin(TRAVEL * next)
      .then(() => opening.take(placeOf(drops.length, next - 1)))
      .then(() => {
        if (alive) setRound(next)
      })
    return () => {
      alive = false
    }
  }, [phase, round, drops.length])

  const done = round >= drops.length
  const card = LIST_CARD[drops.length] ?? LIST_CARD[3]!

  return createPortal(
    <div
      ref={root}
      role="dialog"
      aria-modal="true"
      aria-label={`Ouverture du ${titled(definition.name)}`}
      tabIndex={-1}
      className="fixed inset-0 z-[var(--z-dialog)] animate-fade-in overflow-hidden bg-void outline-none"
    >
      <canvas ref={canvas} aria-hidden className="absolute inset-0 size-full" />
      <div className="absolute top-24 left-32 flex h-[calc(48*var(--ui-unit))] flex-col gap-6">
        <Kicker tone="roy">{titled(definition.name)}</Kicker>
        <span className="font-mono text-xs text-text-dim">Ce que la caisse a donné</span>
      </div>
      <ul className="absolute top-[calc(84*var(--ui-unit))] left-32 flex flex-col gap-8" aria-live="polite" aria-label="Ce que la caisse a donné">
        {drops.slice(0, round).map((drop, at) => {
          const { name, kind, picture, layers } = crateItemOf(drop)
          return (
            <li key={at}>
              <LootCard name={name} kind={kind} rarity={drop.rarity} picture={picture} layers={layers} landed className={card.card} />
            </li>
          )
        })}
      </ul>
      <div className="absolute bottom-32 left-1/2 -translate-x-1/2">
        <Button
          variant="primary"
          size="lg"
          icon={phase === "ready" || phase === "falling" ? "crate" : "check"}
          disabled={phase === "falling" || ((phase === "opening" || phase === "sliding") && !done)}
          onClick={() => {
            if (phase === "ready") {
              setPhase("opening")
              void room.current?.open().then(() => setPhase("sliding"))
            } else if (done) onCollect()
          }}
        >
          {phase === "ready" || phase === "falling" ? "Ouvrir" : done ? "Récupérer" : "…"}
        </Button>
      </div>
    </div>,
    document.body,
  )
}
