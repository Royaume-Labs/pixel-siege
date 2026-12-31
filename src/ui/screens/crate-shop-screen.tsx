/*
 * BOUTIQUE, caisses: three crates sold side by side on the tiles of the ways
 * in, a crate turning on each. OUVRIR asks before it pays; the rest of the
 * tile opens the page of the crate: what it is and what it holds on the
 * left, the crate on the stage with its purchase under. The crate is bought
 * from the server, which alone draws what it holds: the page only counts
 * what may come out.
 */
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent } from "react"
import { crateContents, crateValue, CRATES, type CrateContent, type CrateDefinition, type CrateDrop, type CrateId } from "@/game/data/crates"
import { SKIN_RARITIES, type SkinRarity } from "@/game/data/skins"
import type { ModelShowcase } from "@/game/render/model-showcase"
import { Button } from "@/ui/components/button"
import { ConfirmDialog } from "@/ui/components/confirm-dialog"
import { HomeTile } from "@/ui/components/home-tile"
import { OutfitPrice } from "@/ui/components/outfit-price"
import { PageScreen } from "@/ui/components/page-screen"
import { Panel } from "@/ui/components/panel"
import { PreviewState } from "@/ui/components/preview-state"
import { RoyIcon } from "@/ui/components/roy-icon"
import { WardrobeStage } from "@/ui/components/wardrobe-stage"
import { useLivePreview } from "@/ui/hooks/use-live-preview"
import { useTurntable } from "@/ui/hooks/use-turntable"
import { CrateOpening, type CrateOpeningProps } from "@/ui/screens/crate-opening"
import { formatNumber } from "@/ui/screens/hud-format"
import "@/ui/styles/crates.css"

export interface CrateShopScreenProps {
  /** Whether ROY is set up: without it no crate is sold, and the button says so. */
  selling: boolean
  /** ROY the player has, `null` while the balance cannot be read: the server then decides. */
  balance: number | null
  /** Draws the room and the crate bought, on the canvas it is given. */
  createScene: CrateOpeningProps["createScene"]
  /** A chest of the game on a tile or on the stage; absent where the game draws nothing. */
  createShowcase?: (canvas: HTMLCanvasElement) => Promise<ModelShowcase>
  /** True while the server is asked for a crate. */
  buying: boolean
  /** The sound of the arc between two rounds of an opening; absent where the game has none. */
  onArc?: () => void
  /** Why the last purchase was refused, as the player reads it; `""` when it was paid. */
  error: string
  /** Asks the server for a crate, and gives back what it drew, or `null` when it was refused. */
  onBuy: (crate: CrateId) => Promise<readonly CrateDrop[] | null>
  /** Reads the balance and what the player owns again: once on arrival, then after a purchase. */
  onRefresh: () => void
  /** The opening of the crate paid for is over and closed: a crate may be bought again. */
  onCollected: () => void
  /** A crate was paid for: the ROY of the bar is read again, the casino moves the balance too. */
  onPaid: () => void
  /** The crate the way in showed: its tile has the focus on arrival, that the eye follows. */
  at?: CrateId
  onBack: () => void
}

/** An opening over the shop: nothing leaves it, not even Escape. */
const STAY = () => {}

const PERCENT = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 })

/** The rarities of a drop, commonest first. */
const RARITIES = Object.keys(SKIN_RARITIES) as SkinRarity[]

const percent = (share: number) => `${PERCENT.format(share)}\u00a0%`

const tint = (color: string) => ({ "--rarity": color }) as CSSProperties

/** « COFFRE ROYAUME » as it is read: « Coffre Royaume ». */
const titled = (name: string) => name.toLowerCase().replace(/(^|\s)\S/g, (letter) => letter.toUpperCase())

/** The share of its stage a crate covers on a tile: as it did before the shared tile, air around it on every side. */
const CRATE_ON_TILE = 0.6

/** A button that cannot be pressed says why; the price stays in its tip. */
const refusalOf = (selling: boolean, balance: number | null, price: number) =>
  !selling ? "Aucun compte ROY" : balance !== null && balance < price ? "Pas assez de ROY" : ""

interface CrateTileProps extends Pick<CrateShopScreenProps, "balance" | "buying" | "createShowcase" | "selling"> {
  crate: CrateDefinition
  /** True while the pointer, or the focus, is on the tile: the crate turns then, and comes back after. */
  turning: boolean
  onAsk: () => void
  /** The tile was entered or left by the pointer or the focus. */
  onOver: (over: boolean) => void
  onOpen: () => void
}

/** A crate on a tile of the ways in: still, turning only under the eye, its name, its price, the button that opens it. The rest of the tile opens its page. */
const CrateTile = ({ crate, selling, balance, buying, createShowcase, turning, onAsk, onOver, onOpen }: CrateTileProps) => {
  const canvas = useRef<HTMLCanvasElement>(null)
  const { preview, failed } = useLivePreview(createShowcase, canvas, (showcase) => showcase.model(`loot/chest-${crate.model}`, CRATE_ON_TILE))
  const price = formatNumber(crate.price)
  const refused = refusalOf(selling, balance, crate.price)

  useTurntable(turning, (angle) => preview?.turn(angle))

  // OUVRIR asks before it pays; anywhere else on the tile opens its page, by click or by Enter on the tile.
  const elsewhere = (event: MouseEvent<HTMLElement>) => {
    if (!(event.target as HTMLElement).closest("button")) onOpen()
  }
  const entered = (event: KeyboardEvent<HTMLElement>) => {
    if (event.target === event.currentTarget && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault()
      onOpen()
    }
  }

  return (
    <HomeTile
      as="article"
      className="crate-tile ui-home-tile--way"
      data-crate={crate.id}
      tabIndex={0}
      aria-label={`${titled(crate.name)} : ce qu’elle contient`}
      onClick={elsewhere}
      onKeyDown={entered}
      onPointerEnter={() => onOver(true)}
      onPointerLeave={() => onOver(false)}
      onFocus={() => onOver(true)}
      onBlur={() => onOver(false)}
      title={titled(crate.name)}
      description={`${price} ROY`}
      stage={
        <>
          <canvas ref={canvas} />
          {failed && <p className="preview-missing">Aperçu de la caisse indisponible.</p>}
        </>
      }
      action={
        <Button variant="primary" disabled={buying || !!refused} title={refused ? `OUVRIR · ${price} ROY` : undefined} onClick={onAsk}>
          <RoyIcon />
          {refused || `OUVRIR · ${price} ROY`}
        </Button>
      }
    />
  )
}

/** The card of the crate, on the left: its name, what it is and its price, its chances by rarity with how many items each holds, the bonus, what an opening is worth. */
const CrateFacts = ({ crate }: { crate: CrateDefinition }) => {
  const rows = crateContents(crate.id)
  // A universal skin is listed once by weapon of the contents: one item all the same.
  const held = (of: (row: CrateContent) => boolean) => new Set(rows.filter(of).flatMap((row) => row.items.map((item) => `${row.kind}:${item.id}`))).size
  const worth = crateValue(crate.id)

  return (
    <>
      <h2 className="ui-section crate-page__name">{titled(crate.name)}</h2>
      <p className="ui-label">{`Caisse · ${formatNumber(crate.price)} ROY`}</p>
      <p className="ui-note">Un objet sûr, un deuxième et un troisième par chance.</p>
      <ul className="crate-page__odds">
        {RARITIES.map((rarity) => {
          const share = rows.filter((row) => row.rarity === rarity).reduce((sum, row) => sum + row.chance, 0)

          return (
            <li key={rarity} className="ui-label" style={tint(SKIN_RARITIES[rarity].color)}>
              {`${SKIN_RARITIES[rarity].name} · ${percent(share)} · ${formatNumber(held((row) => row.rarity === rarity))} objets`}
            </li>
          )
        })}
        <li className="ui-label">{`Un second objet : ${percent(crate.bonus.second * 100)} · Un troisième : ${percent(crate.bonus.third * 100)}`}</li>
      </ul>
      <div className="crate-contents__worth" role="group" aria-label="Valeur d’une ouverture">
        <p>{`Valeur moyenne : ${formatNumber(worth.average)} ROY`}</p>
        <p>{`Meilleur objet : ${formatNumber(worth.best)} ROY`}</p>
        <p>{`Objet le plus modeste : ${formatNumber(worth.worst)} ROY`}</p>
      </div>
      <p className="crate-contents__foot">Les objets en double deviennent un boost d’XP.</p>
    </>
  )
}

interface CratePageProps extends Pick<CrateShopScreenProps, "balance" | "buying" | "createShowcase" | "error" | "selling"> {
  crate: CrateDefinition
  onBuy: (crate: CrateId) => Promise<readonly CrateDrop[] | null>
  onOpened: (crate: CrateId, drops: readonly CrateDrop[]) => void
  children?: React.ReactNode
  onBack: () => void
}

/** The page of a crate: what it is and what it holds on the left, the crate on the stage, turned by hand, its purchase under. */
const CratePage = ({ crate, selling, balance, buying, createShowcase, error, onBuy, onOpened, children, onBack }: CratePageProps) => {
  const canvas = useRef<HTMLCanvasElement>(null)
  /** Whether the purchase is asked, until the confirmation is answered. */
  const [asking, setAsking] = useState(false)
  const { preview, failed } = useLivePreview(createShowcase, canvas, (showcase) => showcase.model(`loot/chest-${crate.model}`))
  const price = formatNumber(crate.price)

  // The crate turns on its own while the page is open, and by hand across the stage.
  useTurntable(!!preview, (angle) => preview?.turn(angle))

  const buy = async () => {
    // The question closes before anything is asked: it is never on screen under the room, nor after it.
    setAsking(false)
    const drops = await onBuy(crate.id)

    // Only what the server drew opens a crate: a purchase refused opens nothing.
    if (drops) onOpened(crate.id, drops)
  }

  const refused = refusalOf(selling, balance, crate.price)
  const said = error || (refused === "Pas assez de ROY" ? "Pas assez de ROY." : "")

  return (
    <PageScreen title="BOUTIQUE" subtitle="Caisses" full fill onBack={onBack}>
      <div className="crate-page">
        <Panel className="crate-page__card">
          <CrateFacts crate={crate} />
        </Panel>
        <div className="crate-page__stage">
          <WardrobeStage canvasRef={canvas} onTurn={(angle) => preview?.turn(angle)} label="Aperçu de la caisse, à faire tourner en glissant">
            <PreviewState state={failed ? "failed" : preview ? "ready" : "loading"} />
            <div className="outfit-page__buy">
              <div className="outfit__deal">
                <p className="outfit__deal-line">
                  <span className="outfit__deal-label">Prix</span>
                  <OutfitPrice full={crate.price} price={crate.price} />
                </p>
                <Button variant="primary" disabled={buying || !!refused} title={refused ? `OUVRIR · ${price} ROY` : undefined} onClick={() => setAsking(true)}>
                  <RoyIcon />
                  {refused || `OUVRIR · ${price} ROY`}
                </Button>
                <p className="wardrobe__note" role="status">
                  {said}
                </p>
              </div>
            </div>
          </WardrobeStage>
        </div>
      </div>
      {asking && (
        <ConfirmDialog
          title="Ouvrir ce coffre ?"
          message={`${titled(crate.name)} : ${price} ROY`}
          confirmLabel="OUVRIR"
          onConfirm={() => void buy()}
          onCancel={() => setAsking(false)}
        />
      )}
      {children}
    </PageScreen>
  )
}

export const CrateShopScreen = ({
  selling,
  balance,
  createScene,
  createShowcase,
  buying,
  onArc,
  error,
  onBuy,
  onRefresh,
  onCollected,
  onPaid,
  at,
  onBack,
}: CrateShopScreenProps) => {
  /** The crate whose page is shown, `null` while the three are listed. */
  const [opened, setOpened] = useState<CrateId | null>(null)
  /** The crate whose purchase is asked from the list, until the confirmation is answered. */
  const [asking, setAsking] = useState<CrateId | null>(null)
  /** The crate paid for and what the server drew in it: the opening being played. */
  const [opening, setOpening] = useState<{
    crate: CrateId
    drops: readonly CrateDrop[]
  } | null>(null)
  /** The tile under the pointer, or the focus: its crate is the one turning, as on the home of the shop. The crate the way in showed comes first. */
  const [over, setOver] = useState<CrateId | null>(at ?? null)
  const list = useRef<HTMLDivElement>(null)

  // Once, on arrival: the casino moves the balance too. Never from a render, and never again on a failed answer.
  const arrived = useRef(false)

  useEffect(() => {
    if (arrived.current) return

    arrived.current = true
    onRefresh()
    // The crate the way in showed is the one under the eye: its tile has the focus, and turns.
    list.current?.querySelector<HTMLElement>(`[data-crate="${at}"]`)?.focus()
  }, [at, onRefresh])

  const crateOf = (id: CrateId) => CRATES.find(({ id: known }) => known === id)!
  const listed = opened ? crateOf(opened) : undefined
  const asked = asking ? crateOf(asking) : undefined

  const buy = async (crate: CrateId) => {
    const drops = await onBuy(crate)

    // A purchase moves the balance and what the player owns, paid or refused: read again, from this action alone.
    onRefresh()
    if (drops) onPaid()
    return drops
  }
  // Only what the server drew opens a crate: a purchase refused opens nothing.
  const openedBy = (crate: CrateId, drops: readonly CrateDrop[] | null) => {
    if (drops) setOpening({ crate, drops })
  }
  const opening_ = opening && (
    <CrateOpening
      crate={opening.crate}
      drops={opening.drops}
      createScene={createScene}
      onArc={onArc}
      onCollect={() => {
        setOpening(null)
        onCollected()
      }}
    />
  )
  // No crate is sold while one opens: the question would stay under the room, and a second click would pay twice.
  const selling_ = buying || opening !== null

  if (listed) {
    return (
      <CratePage
        crate={listed}
        selling={selling}
        balance={balance}
        buying={selling_}
        createShowcase={createShowcase}
        error={error}
        onBuy={buy}
        onOpened={openedBy}
        onBack={opening ? STAY : () => setOpened(null)}
      >
        {opening_}
      </CratePage>
    )
  }

  return (
    <PageScreen title="BOUTIQUE" subtitle="Caisses" full onBack={opening ? STAY : onBack}>
      {error && (
        <p className="ui-note" role="status">
          {error}
        </p>
      )}
      <div className="shop__sections" ref={list}>
        {CRATES.map((crate) => (
          <CrateTile
            key={crate.id}
            data-crate={crate.id}
            crate={crate}
            selling={selling}
            balance={balance}
            buying={selling_}
            createShowcase={createShowcase}
            turning={over === crate.id}
            onAsk={() => setAsking(crate.id)}
            onOver={(entered) => setOver(entered ? crate.id : null)}
            onOpen={() => setOpened(crate.id)}
          />
        ))}
      </div>
      {asked && (
        <ConfirmDialog
          title="Ouvrir ce coffre ?"
          message={`${titled(asked.name)} : ${formatNumber(asked.price)} ROY`}
          confirmLabel="OUVRIR"
          // The question closes before anything is asked: it is never on screen under the room, nor after it.
          onConfirm={() => {
            const crate = asked.id

            setAsking(null)
            void buy(crate).then((drops) => openedBy(crate, drops))
          }}
          onCancel={() => setAsking(null)}
        />
      )}
      {opening_}
    </PageScreen>
  )
}
