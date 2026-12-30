/*
 * The crates of the shop. A crate is bought from the server, which alone draws
 * what it holds and says it in its answer: the browser only shows it, in a
 * scene led step by step, the drops won on a ribbon of cards that stops where
 * the server said. The cards between are decoys: never written anywhere, never given.
 */
import { useCallback, useEffect, useRef, useState } from "react"
import { boostPicture } from "@/game/data/boost-pictures"
import type { CrateDefinition, CrateDrop, CrateDropKind, CrateId } from "@/game/data/crates"
import { KINGDOM_ARMS } from "@/game/data/kingdom-arms"
import { finishPicture } from "@/game/data/finish-pictures"
import { finishOf, type ShotFinish } from "@/game/data/shot-finishes"
import { COMMON_SKIN, skinFile, type SkinRarity } from "@/game/data/skins"
import { pieceLayers, type PictureLayer } from "@/game/data/wardrobe-pictures"
import type { CrateOpeningOptions as CrateRoomOptions } from "@/game/render/crate-opening"

/** Why the server left a crate closed; `failed` is any other answer, or none. */
export type CrateRefusal = "insufficient" | "unknown-player" | "failed"

/** What a refusal says to the player. */
export const CRATE_REFUSALS: Readonly<Record<CrateRefusal, string>> = {
  insufficient: "Pas assez de ROY.",
  "unknown-player": "Aucun compte ROY : connectez-vous d’abord au casino.",
  failed: "La boutique ne répond pas. Réessayez dans un instant.",
}

class Refused extends Error {
  constructor(readonly refusal: CrateRefusal) {
    super(refusal)
  }
}

const json = (body: object) => ({
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
})

/** What the body of an answer says of its refusal: the server writes it as `error`; `undefined` when there is none. */
const resultOf = async (response: Response) => {
  try {
    const body = (await response.json()) as {
      error?: unknown
      result?: unknown
    }
    return body.error ?? body.result
  } catch {
    return undefined
  }
}

/**
 * How the server refuses a crate: 402 short of ROY, 503 ROY not set up, and a
 * 404 only where its body says the player has no ROY account, since a route
 * the server lacks answers 404 as well. Anything else is `failed`.
 */
const refusalOf = async (response: Response): Promise<CrateRefusal | null> => {
  if (response.ok) return null
  if (response.status === 402) return "insufficient"
  if (response.status === 503) return "unknown-player"
  if (response.status === 404 && (await resultOf(response)) === "unknown-player") return "unknown-player"

  return "failed"
}

/**
 * The purchase of a crate. `buyCrate` asks the server and gives back what it
 * drew, or `null` and says why in `error`: a crate refused opens nothing.
 * `busy` is true from the crate paid for until `release` is called, once its
 * opening is over: no second crate is asked meanwhile.
 */
export function useCrates() {
  /** True while the server is asked. */
  const [buying, setBuying] = useState(false)
  /** Why the last purchase was refused, as the player reads it; `""` when it was paid. */
  const [error, setError] = useState("")
  /** A crate was paid for and its opening is not over yet. */
  const [busy, setBusy] = useState(false)
  const held = useRef(false)

  const buyCrate = useCallback(async (crate: CrateId): Promise<readonly CrateDrop[] | null> => {
    // An opening under way: the request is not even sent.
    if (held.current) return null

    setBuying(true)
    setError("")

    try {
      const response = await fetch("/api/shop/crates", json({ crate }))

      const refusal = await refusalOf(response)

      if (refusal) throw new Refused(refusal)

      const { drops } = (await response.json()) as { drops?: unknown }

      // An answer without a list of drops says nothing of the crate: not one opens on it.
      if (!Array.isArray(drops)) throw new Error("The answer holds no drops")

      held.current = true
      setBusy(true)
      return drops as readonly CrateDrop[]
    } catch (error) {
      if (!(error instanceof Refused)) console.error("Cannot buy a crate", error)
      setError(CRATE_REFUSALS[error instanceof Refused ? error.refusal : "failed"])
      return null
    } finally {
      setBuying(false)
    }
  }, [])

  /** The opening of the crate paid for is over: a crate may be bought again. */
  const release = useCallback(() => {
    held.current = false
    setBusy(false)
  }, [])

  return { buying, error, busy, buyCrate, release }
}

export type CrateOpeningPhase = "falling" | "ready" | "opening" | "spinning" | "revealed"

/** The scene of an opening, drawn by the game: what the sequence leads. */
export interface CrateOpeningScene {
  /** Resolves once the crate has landed. */
  settled(): Promise<void>
  /** Opens the crate with light; resolves once it is open. */
  open(): Promise<void>
  /** Strikes the open crate with an arc between two rounds; resolves once it is over. */
  bonus(): Promise<void>
  /** Lights the slit of the crate that waits, as a cue that it is about to be opened; fades out once off. */
  cue?(on: boolean): void
  /** The pointer over the canvas: over the crate that waits, its slit lights. */
  point?(clientX: number, clientY: number): void
  dispose(): void
}

/** Draws the room and the crate `style` on the canvas it is given, `options` as the page needs them; `createCrateOpening` of the game is one. */
export type CrateSceneFactory = (
  canvas: HTMLCanvasElement,
  style: CrateDefinition["model"],
  options: Pick<CrateRoomOptions, "transparent">,
) => CrateOpeningScene | Promise<CrateOpeningScene>

/** The room lets the page show through where it draws nothing: the ribbon of cards is the page's, drawn under the crate on the stage. */
export const CRATE_SCENE_OPTIONS = { transparent: true } as const

/**
 * The ribbon of the opening: a straight line of upright cards passing before
 * the crate, lower than it, each a card and six pixels from the next at every
 * width. The cards never move one by one: the whole strip slides, one
 * transform a frame. A round slides the card of the drop under the marker,
 * the middle of the stage before the crate; between two rounds the strip
 * travels `RIBBON_TRAVEL` cards, as the ring turned three turns.
 */
export const RIBBON_TRAVEL = 50
/** The most drops an opening gives, and the cards shown on each side of the stage. */
const MOST_DROPS = 3
const SHOWN_ASIDE = 12
export const RIBBON_CARDS = RIBBON_TRAVEL * MOST_DROPS + SHOWN_ASIDE
/** A round: how long the ribbon slides, and how long an item won stays alone before what follows. */
export const WHEEL_TURN_MS = 2500
export const WHEEL_REST_MS = 500 /** The arc between two rounds: about as long as the scene plays it. */
export const ARC_MS = 600
/** How far past the marker the strip goes before it comes back (in cards). */
const RIBBON_OVERSHOOT = 0.25

/** The place of a drop on the ribbon: `RIBBON_TRAVEL` cards further for each, that each round slides as much. */
export const ribbonSlot = (at: number) => RIBBON_TRAVEL * (at + 1)

/**
 * A round in cards: the card `slot` comes under the marker, a little past,
 * then back. `from` is where the strip stands.
 */
export const ribbonRound = (from: number, slot: number) => {
  const final = slot

  return {
    from,
    peak: final + RIBBON_OVERSHOOT,
    final,
    travel: final - from,
    duration: WHEEL_TURN_MS,
  }
}

/** Share of a round spent going forward: the rest comes back from the overshoot. */
const FORWARD = 0.82

/**
 * Where the strip stands `share` of the way through a round: forward fast
 * then slowing to the overshoot, then back to where it lands. One clock
 * drives it, a frame at a time.
 */
export const ribbonSlide = (spin: {
  from: number
  peak: number
  final: number
}, share: number) => {
  if (share >= 1) return spin.final
  if (share >= FORWARD) {
    const back = (share - FORWARD) / (1 - FORWARD)

    return spin.peak + (spin.final - spin.peak) * (back * back * (3 - 2 * back))
  }

  const eased = 1 - (1 - share / FORWARD) ** 3

  return spin.from + (spin.peak - spin.from) * eased
}

/** A short slide, for a player who asked for less motion. */
export const WHEEL_SLIDE_MS = 250

/**
 * The transform of the strip once it slid by `cards`: every card keeps its
 * place in it, a step (`--ribbon-step`, a card and the gap) from the next, so
 * the gap between two neighbours is the same all along and nothing overlaps.
 */
export const ribbonShift = (cards: number) => `translateX(calc(var(--ribbon-step) * ${(cards ? -cards : 0).toFixed(3)}))`

/** An item a crate can give, as a drop and as a content both say it. */
export interface CrateItem {
  kind: CrateDropKind
  id: string
  weapon: string | null
  rarity: SkinRarity
}

const EXAMPLE = Object.keys(KINGDOM_ARMS)[0]!

const hex = (colour: number) => `#${colour.toString(16).padStart(6, "0")}`

/** A finish of shot without its picture: its three colours as three swatches side by side, parted. */
const finishSwatches = ({ flashCore, flashOuter, tracer }: ShotFinish) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 16" shapeRendering="crispEdges"><rect width="14" height="16" fill="${hex(flashCore)}"/><rect x="17" width="14" height="16" fill="${hex(flashOuter)}"/><rect x="34" width="14" height="16" fill="${hex(tracer)}"/></svg>`,
  )}`

/**
 * The picture of an item, as the cards of the shops show one: the icon of a
 * skin on its weapon, the picture of a finish the delivery brought (its three
 * swatches when it has none), the parchment of a boost. A piece is shown in
 * layers over the bare soldier (`crateLayers`), as the vestiaire shows it.
 */
export const cratePicture = (item: CrateItem): string | undefined => {
  if (item.kind === "skin" && item.id !== COMMON_SKIN) return skinFile(item.weapon ?? EXAMPLE, item.id, "-icon")
  if (item.kind === "finish") return finishPicture(item.id) ?? (finishOf(item.id) ? finishSwatches(finishOf(item.id)!) : undefined)
  if (item.kind === "boost") return boostPicture(item.id)

  return undefined
}

/** The picture of a piece of the soldier: the piece over the bare body, in layers, as the lists of the vestiaire show it; none where the game has no picture of it. */
export const crateLayers = (item: CrateItem): PictureLayer[] => (item.kind === "piece" ? pieceLayers(item.id) : [])

/**
 * A draw for what the ribbon only shows: the cards that are never the result.
 * Seeded by a string, the same seed gives the same draw: neither the draw of
 * the game nor `Math.random()`.
 */
export const visualDraw = (seed: string) => {
  let state = 0

  for (const letter of seed) state = (Math.imul(state ^ letter.charCodeAt(0), 0x01000193) + 0x9e3779b9) | 0

  return () => {
    state = (state + 0x6d2b79f5) | 0
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state)
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296
  }
}

/** Longer than a fall should ever take: past it, the crate opens all the same, the drops are the player's. */
const SETTLE_MAX_MS = 10_000

/** Whether the player asked for less motion: the ribbon then slides a short way instead of travelling. */
const reducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true

export interface CrateOpeningOptions {
  /** What the server drew: a round of the ribbon for each. */
  drops: readonly unknown[]
  /** The sound of the arc between two rounds; absent where the game has none. */
  onArc?: () => void
}

/**
 * The steps of an opening, from the mounting of its room: the scene is made
 * here, on a canvas of its own, and both go together. `phase` goes from the
 * fall to the opening, then the ribbon slides a round a drop and stops on it;
 * `open` plays it all, once the crate has settled. `won` counts the drops the
 * ribbon landed on, `round` is the one it slides for.
 */
export function useCrateOpening(createScene: CrateSceneFactory, style: CrateDefinition["model"], { drops, onArc }: CrateOpeningOptions) {
  /** Where the room is drawn: the canvas is put there with the scene that draws it. */
  const room = useRef<HTMLDivElement>(null)
  /** The strip of cards, slid as one by the rounds. */
  const ribbon = useRef<HTMLDivElement>(null)
  const [phase, setPhase] = useState<CrateOpeningPhase>("falling")
  const [round, setRound] = useState(-1)
  const [won, setWon] = useState(0)
  /** True while the arc strikes the crate between two rounds. */
  const [arc, setArc] = useState(false)
  const scene = useRef<CrateOpeningScene | null>(null)
  /** The scene being made, for an opening asked before it is there. */
  const pending = useRef<Promise<CrateOpeningScene | null>>(Promise.resolve(null))
  /** Where the strip stands, in cards slid. */
  const slid = useRef(0)
  const alive = useRef(false)
  const timer = useRef(0)
  /** The frame the ribbon is drawn on, stopped when the room leaves. */
  const frame = useRef(0)

  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      window.clearTimeout(timer.current)
      window.clearInterval(frame.current)
    }
  }, [])

  useEffect(() => {
    const holder = room.current

    // Nothing to draw in: the steps go on without a scene.
    if (!holder) {
      setPhase("ready")
      return undefined
    }

    // A canvas of its own for each scene: React runs each effect twice in development, and a scene that gives its context back on leaving must not take the one of the next.
    const canvas = document.createElement("canvas")
    holder.replaceChildren(canvas)

    // The pointer over the crate that waits lights its slit: read against the crate by the scene, from the canvas it draws on.
    const over = (event: PointerEvent) => current?.point?.(event.clientX, event.clientY)
    const away = () => current?.point?.(Number.NaN, Number.NaN)
    canvas.addEventListener("pointermove", over)
    canvas.addEventListener("pointerleave", away)
    canvas.addEventListener("pointercancel", away)

    let left = false
    let current: CrateOpeningScene | null = null
    const landed = () => {
      // The crate stands: OUVRIR can be pressed, unless it was already: the opening asked before the landing goes on.
      if (!left) setPhase((last) => (last === "falling" ? "ready" : last))
    }
    const guard = window.setTimeout(landed, SETTLE_MAX_MS)

    /** Holds the scene from now on, or lets it go at once when the room already left. */
    const take = (value: CrateOpeningScene) => {
      if (left) return Promise.resolve(value.dispose())

      current = scene.current = value
      return Promise.resolve(value.settled())
    }

    // A scene that throws before promising is refused like one that rejects.
    let making: Promise<unknown>

    try {
      const made = createScene(canvas, style, CRATE_SCENE_OPTIONS)
      making = made instanceof Promise ? made.then(take) : take(made)
    } catch (error) {
      making = Promise.reject(error)
    }

    making
      .catch((error: unknown) => console.error("Cannot show the opening", error))
      .then(() => {
        window.clearTimeout(guard)
        landed()
      })

    // A scene still being made when OUVRIR is pressed: the opening waits for it, then asks it.
    pending.current = making.then(() => scene.current).catch(() => null)

    return () => {
      left = true
      window.clearTimeout(guard)
      canvas.removeEventListener("pointermove", over)
      canvas.removeEventListener("pointerleave", away)
      canvas.removeEventListener("pointercancel", away)
      scene.current = null
      current?.dispose()
      canvas.remove()
    }
  }, [createScene, style])

  /** Slides the strip through `spin`, one frame at a time on one clock: the strip alone is moved, every card keeping its place in it. Resolves once it landed, or at once if the room leaves. */
  const slideRibbon = (spin: { from: number; peak: number; final: number; duration: number }) =>
    new Promise<void>((done) => {
      const strip = ribbon.current
      const started = Date.now()
      let frames = 0

      const step = () => {
        if (!alive.current || !strip) {
          window.clearInterval(frames)
          return done()
        }

        const elapsed = Date.now() - started

        strip.style.transform = ribbonShift(ribbonSlide(spin, Math.min(1, elapsed / spin.duration)))

        // The last frame lands the ribbon, rather than waiting one more for a few milliseconds.
        if (elapsed + 1000 / 60 < spin.duration) return

        window.clearInterval(frames)
        done()
      }

      frames = window.setInterval(step, 1000 / 60)
    })

  const open = useCallback(async () => {
    // Asked once: while the crate opens, the rounds turn or the drops wait to be taken, a press does nothing.
    if (phase === "opening" || phase === "spinning" || phase === "revealed") return

    setPhase("opening")
    // Asked while the crate still falls, the scene opens it as soon as it stands: the click is not lost.
    try {
      const room = scene.current ?? (await pending.current)

      await room?.open()
    } catch (error) {
      console.error("Cannot open the crate", error)
    }

    if (!alive.current) return

    /** Waits `ms`, or for ever if the room leaves meanwhile: the round then ends with it. */
    const wait = (ms: number) =>
      new Promise<void>((done) => {
        timer.current = window.setTimeout(done, ms)
      })
    const count = drops.length

    setRound(0)
    setPhase("spinning")

    for (let at = 0; at < count; at++) {
      if (at > 0) {
        // The sign of the luck: an arc strikes the open crate before the ribbon slides again.
        setArc(true)
        await scene.current?.bonus().catch((error: unknown) => console.error("Cannot strike the crate", error))
        onArc?.()

        if (!alive.current) return

        await wait(ARC_MS)

        if (!alive.current) return

        setArc(false)
      }

      const spin = ribbonRound(slid.current, ribbonSlot(at))
      slid.current = spin.final
      // Less motion asked: a short slide of one card, never a jump; otherwise the whole round.
      await slideRibbon(reducedMotion() ? { from: spin.final - 1, peak: spin.final, final: spin.final, duration: WHEEL_SLIDE_MS } : spin)

      if (!alive.current) return

      setWon(at + 1)

      if (at + 1 < count) {
        await wait(WHEEL_REST_MS)

        if (!alive.current) return
      }
    }

    setPhase("revealed")
  }, [phase, drops, onArc])

  /** Lights the slit of the crate that waits, or lets its light fade: the cue of the button, held, hovered or keyed. */
  const lit = useCallback((on: boolean) => scene.current?.cue?.(on), [])

  return { phase, round, won, arc, open, room, ribbon, lit }
}
