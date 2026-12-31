/*
 * The opening of a crate: the interface fades out under a black room, the
 * crate falls in and waits, opens, and a ribbon of cards slides before it, a
 * round a drop, and stops under the marker on what the server drew. The drops
 * are the server's: the other cards are decoys, never written anywhere, never given.
 */
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react"
import { createPortal } from "react-dom"
import { boostOf } from "@/game/data/boosts"
import { crateContents, CRATES, type CrateDrop, type CrateId } from "@/game/data/crates"
import { KINGDOM_ARMS } from "@/game/data/kingdom-arms"
import { finishOf } from "@/game/data/shot-finishes"
import { skinOf, SKIN_RARITIES, type SkinRarity } from "@/game/data/skins"
import { nameOfPiece, WARDROBE_COLLECTIONS } from "@/game/data/wardrobe"
import { classNames } from "@/ui/components/class-names"
import { PictureLayers } from "@/ui/components/picture-layers"
import { Button } from "@/ui/components/button"
import { ShopCard } from "@/ui/components/shop-card"
import { crateLayers, cratePicture, RIBBON_CARDS, ribbonSlot, useCrateOpening, visualDraw, type CrateItem, type CrateSceneFactory } from "@/ui/hooks/use-crates"
import { SLOT_LABELS, shortName } from "@/ui/screens/wardrobe-wording"
import "@/ui/styles/crates.css"

/** The fade of the interface out, then of the room away: CSS runs for as long. */
export const CRATE_OPENING_FADE_MS = 300

export interface CrateOpeningProps {
  /** The crate bought, drawn in the room under its own model. */
  crate: CrateId
  /** What the server drew in it, shown as it came. */
  drops: readonly CrateDrop[]
  /** Draws the room and the crate on the canvas it is given. */
  createScene: CrateSceneFactory
  /** The sound of the arc between two rounds; absent where the game has none. */
  onArc?: () => void
  /** The drops are taken: the sequence is over, and they go back to whoever shows them. */
  onCollect: (drops: readonly CrateDrop[]) => void
}

/** A card of the ribbon: a drop on its round, or a decoy. */
interface RibbonItem extends CrateItem {
  /** The round of the drop this item was drawn for; a decoy has none. */
  won?: number
}

/** The collection holding a piece, by its name without its note. */
const collectionOf = (piece: string) => shortName(WARDROBE_COLLECTIONS.find(({ pieces }) => pieces.some(({ id }) => id === piece))?.name ?? "")

/** The weapon a universal skin is tried on, as the skin shop shows it. */
const EXAMPLE = Object.keys(KINGDOM_ARMS)[0]!

/** A skin where it is sold: for its weapon, or among any weapon's for a universal one. */
const skinAnywhere = (weapon: string | null, id: string) => skinOf(weapon ?? EXAMPLE, id) ?? skinOf(EXAMPLE, id)

/** The frame of what has no rarity the game knows. */
const PLAIN = "var(--color-text-dim)"

interface Shown {
  name: string
  /** What it is: a skin of a weapon, a piece of the soldier, an XP boost, a finish of shot. */
  kind: string
  rarity: string
  /** The colour of its rarity, on the frame and in the glow. */
  color: string
}

/** An item the catalogues do not name: its id, and that it is not known. Never a throw. */
const unnamed = (id: unknown): Shown => ({ name: typeof id === "string" && id ? id : "Sans nom", kind: "Objet inconnu", rarity: "", color: PLAIN })

/** The rarity of a drop as the game knows it, `undefined` for any other name. */
const rarityOf = (rarity: unknown) => (typeof rarity === "string" && Object.hasOwn(SKIN_RARITIES, rarity) ? SKIN_RARITIES[rarity as SkinRarity] : undefined)

const isDrop = (drop: unknown): drop is CrateDrop =>
  !!drop && typeof drop === "object" && typeof (drop as CrateDrop).id === "string" && typeof (drop as CrateDrop).kind === "string"

/** An item as it is said, whatever it looks like. */
const shownOf = (drop: unknown): Shown => {
  if (!isDrop(drop)) return unnamed((drop as CrateDrop | null)?.id)

  const { kind, rarity, weapon } = drop
  const id = String(drop.id)
  const known = rarityOf(rarity)
  const said = { rarity: known?.name ?? "", color: known?.color ?? PLAIN }

  if (kind === "skin") {
    const skin = skinAnywhere(typeof weapon === "string" ? weapon : null, id)

    return {
      ...said,
      name: skin?.name ?? id,
      kind: skin?.universal || !weapon ? "Skin pour toutes les armes" : `Skin de ${KINGDOM_ARMS[weapon as string]?.name ?? weapon}`,
    }
  }

  if (kind === "piece") {
    const slot = WARDROBE_COLLECTIONS.flatMap(({ pieces }) => pieces).find(({ id: piece }) => piece === id)?.slot
    const collection = collectionOf(id)

    return {
      ...said,
      name: nameOfPiece(id),
      kind: [slot ? (SLOT_LABELS[slot] ?? slot) : "", collection].filter(Boolean).join(" · "),
    }
  }

  if (kind === "boost") return {
    ...said,
    name: boostOf(id)?.name ?? id,
    kind: "Boost d’XP",
  }

  if (kind === "finish") return {
    ...said,
    name: finishOf(id)?.name ?? id,
    kind: "Finition de tir",
  }

  return unnamed(id)
}

/**
 * The ribbon of an opening: the drops the server drew on their cards, `RIBBON_TRAVEL`
 * cards apart, the other cards what the crate can give but never will, drawn
 * for the eye alone by the visual generator, never twice, never a drop. Only
 * the server's cards are granted and stop under the marker.
 */
const ribbonCards = (crate: CrateId, drops: readonly unknown[]): (RibbonItem | null)[] => {
  const real = drops.filter(isDrop)

  const cards: (RibbonItem | null)[] = Array<RibbonItem | null>(RIBBON_CARDS).fill(null)

  real.forEach((drop, at) => {
    if (ribbonSlot(at) < RIBBON_CARDS) cards[ribbonSlot(at)] = { kind: drop.kind, id: drop.id, weapon: drop.weapon ?? null, rarity: drop.rarity, won: at }
  })

  // Everything the crate can give, once each, drawn in an order of its own: the same drops give the same ribbon, from one frame to the next.
  const seen = new Set(real.map((drop) => `${drop.kind}:${drop.id}`))
  const pool = crateContents(crate).flatMap((row) =>
    row.items.flatMap((item) => {
      const key = `${row.kind}:${item.id}`

      return seen.has(key) ? [] : (seen.add(key), [{ kind: row.kind, id: item.id, weapon: item.weapon, rarity: row.rarity }])
    }),
  )

  const draw = visualDraw(`crate-ribbon:${crate}:${real.map((drop) => `${drop.kind}:${drop.id}`).join(",")}`)

  for (let at = pool.length - 1; at > 0; at--) {
    const other = Math.floor(draw() * (at + 1))
    ;[pool[at], pool[other]] = [pool[other]!, pool[at]!]
  }

  // Nothing more the crate holds: the ribbon keeps empty places rather than twice the same card.
  return cards.map((card) => card ?? pool.shift() ?? null)
}

/** The picture of a card: asked a second time when the first answer was lost, once; a card keeps its picture through a network's hiccup. */
const CardPicture = ({ src }: { src: string }) => {
  const [tries, setTries] = useState(0)

  return <img key={tries} src={src} alt="" loading="lazy" onError={tries ? undefined : () => setTries(1)} />
}

/** A card of the ribbon: upright at its place in the strip, the picture of the item whole over its name (a piece in layers over the bare soldier). Lit once the ribbon stopped on it; nothing where the item is unknown and nameless. */
const RibbonCard = ({ item, at, rounds }: { item: unknown; at: number; rounds: number }) => {
  if (!isDrop(item)) return null

  const said = shownOf(item)
  const crateItem: CrateItem = { kind: item.kind, id: item.id, weapon: item.weapon ?? null, rarity: item.rarity }
  const picture = cratePicture(crateItem)
  const layers = crateLayers(crateItem)
  const landed = (item as RibbonItem).won !== undefined && (item as RibbonItem).won! < rounds

  return (
    <div
      data-slot={at}
      data-item={`${item.kind}:${item.id}`}
      className={classNames("crate-item", landed && "crate-item--won")}
      style={{ "--rarity": said.color, "--i": at } as CSSProperties}
    >
      <span className={classNames("crate-item__frame", !picture && layers.length === 0 && "crate-item__frame--empty")}>
        {picture && <CardPicture src={picture} />}
        {layers.length > 0 && <PictureLayers layers={layers} />}
      </span>
      <b className={classNames("crate-item__name", said.name.length > 16 && "crate-item__name--long")}>{said.name}</b>
    </div>
  )
}

/**
 * The sequence of an opening, over the whole window and above the whole site,
 * the page inert under it. Escape does nothing in it: the drops are taken
 * with the one button of the room, and only once the ribbon has stopped on
 * each of them.
 */
export const CrateOpening = ({ crate, drops, createScene, onArc, onCollect }: CrateOpeningProps) => {
  const bought = CRATES.find(({ id }) => id === crate)
  const shown = Array.isArray(drops) ? drops : []
  const { phase, won, arc, open, room, ribbon, lit } = useCrateOpening(createScene, bought?.model ?? "kingdom", { drops: shown, onArc })
  const [leaving, setLeaving] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const action = useRef<HTMLButtonElement>(null)
  const fade = useRef(0)
  const cards = ribbonCards(crate, shown)
  const real = shown.filter(isDrop)

  const sliding = phase === "spinning" || phase === "revealed"
  // OUVRIR before the crate is opened, RÉCUPÉRER from then on: one button, one place.
  const opened = phase === "opening" || sliding

  // Over the whole site, the keyboard comes here, and goes back where it was once the room leaves. The page never scrolls under a screen of the game.
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null

    root.current?.focus()
    return () => before?.focus?.()
  }, [])

  // The one button of the room keeps the focus, backwards as forwards.
  useEffect(() => {
    if (phase === "ready" || phase === "revealed") action.current?.focus()
    else root.current?.focus()
  }, [phase])

  useEffect(() => () => window.clearTimeout(fade.current), [])

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") event.preventDefault()
    if (event.key !== "Tab") return

    event.preventDefault()
    root.current?.querySelector<HTMLButtonElement>("button:not(:disabled)")?.focus()
  }

  const collect = () => {
    setLeaving(true)
    fade.current = window.setTimeout(() => onCollect(shown), CRATE_OPENING_FADE_MS)
  }

  return createPortal(
    <div
      ref={root}
      className={classNames("crate-opening", leaving && "crate-opening--out", arc && "crate-opening--arc", sliding && "crate-opening--sliding")}
      role="dialog"
      aria-modal="true"
      aria-label={`Ouverture du ${bought?.name.toLowerCase() ?? "coffre"}`}
      tabIndex={-1}
      onKeyDown={onKeyDown}
    >
      <div className="crate-opening__stage" aria-hidden="true">
        {/* The canvas of the room: the crate and its light. */}
        <div ref={room} className="crate-opening__room" />
        {/* The ribbon: a window as wide as the stage, cutting the cards that enter or leave at its edges; the strip slides in it as one. */}
        <div className="crate-ribbon">
          <div ref={ribbon} className="crate-ribbon__track">
            {cards.map((item, at) => (
              <RibbonCard key={at} item={item} at={at} rounds={won} />
            ))}
          </div>
        </div>
      </div>
      {/* What was won, a card a drop as each round ends, in the upper third: never over the crate nor over the ribbon. */}
      <ul className="crate-opening__won" aria-live="polite" aria-label="Ce que la caisse a donné">
        {real.slice(0, won).map((drop, at) => {
          const said = shownOf(drop)
          const item: CrateItem = { kind: drop.kind, id: drop.id, weapon: drop.weapon ?? null, rarity: drop.rarity }

          return (
            <li key={at}>
              <ShopCard
                className="outfit--skin"
                rarity={{ name: said.rarity || "Objet", color: said.color }}
                picture={cratePicture(item)}
                layers={crateLayers(item).length > 0 ? crateLayers(item) : undefined}
                icon
                name={said.name}
                tabIndex={-1}
              >
                {said.kind}
              </ShopCard>
            </li>
          )
        })}
      </ul>
      <Button
        ref={action}
        className="crate-opening__action"
        variant="primary"
        disabled={opened && phase !== "revealed"}
        // The cue of the slit: the button hovered, held pressed, or held from the keyboard.
        onPointerEnter={() => lit(true)}
        onPointerLeave={() => lit(false)}
        onPointerDown={() => lit(true)}
        onPointerUp={() => lit(false)}
        onPointerCancel={() => lit(false)}
        onKeyDown={(event) => {
          if (!event.repeat && (event.key === "Enter" || event.key === " ")) lit(true)
        }}
        onKeyUp={(event) => {
          if (event.key === "Enter" || event.key === " ") lit(false)
        }}
        onBlur={() => lit(false)}
        onClick={() => (opened ? collect() : void open())}
      >
        {opened ? "RÉCUPÉRER" : "OUVRIR"}
      </Button>
    </div>,
    document.body,
  )
}
