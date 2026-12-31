/*
 * Wardrobe of the soldier, in three columns: on the left the elements to
 * change, the slots and the outfits, as the game's lists; in the middle the
 * soldier on its stage, turned by dragging; on the right what the element
 * chosen offers. Only what the player owns is there: the vestiaire is where
 * one wears what one has, the shop where one buys the rest.
 */
import { useRef, useState } from "react"
import { canWear, fullLook } from "@/game/data/wardrobe"
import { closeUpLayers, lookLayers } from "@/game/data/wardrobe-pictures"
import { BaseTabs } from "@/ui/base/tabs"
import { Button } from "@/ui/components/button"
import { ConfirmDialog } from "@/ui/components/confirm-dialog"
import { PageScreen } from "@/ui/components/page-screen"
import { PictureLayers } from "@/ui/components/picture-layers"
import { PreviewState } from "@/ui/components/preview-state"
import { WardrobeStage } from "@/ui/components/wardrobe-stage"
import { useLookSync } from "@/ui/hooks/use-look-sync"
import { useSoldierPreview, type SoldierPreview } from "@/ui/hooks/use-soldier-preview"
import type { Look, SavedWardrobe } from "@/ui/hooks/use-wardrobe"
import { WardrobeOutfits, WardrobePieces } from "@/ui/screens/wardrobe-panels"
import { sortPieces } from "@/ui/screens/wardrobe-order"
import { shortName, SLOT_LABELS } from "@/ui/screens/wardrobe-wording"

export interface WardrobeCollection {
  id: string
  /** The file of the collection, which names its pictures. */
  file?: string
  name: string
  pieces: readonly {
    id: string
    slot: string
    name: string
  }[]
  outfits: readonly {
    number: number
    name: string
    pieces: Look
  }[]
}

/** What the game offers to wear. */
export interface Wardrobe {
  slots: readonly string[]
  collections: readonly WardrobeCollection[]
  defaults: Look
  createPreview: (canvas: HTMLCanvasElement) => Promise<SoldierPreview>
}

export interface WardrobeScreenProps extends Wardrobe {
  /** What the player may wear: bought, free, or everything where nothing is sold. */
  owned: ReadonlySet<string>
  saved: SavedWardrobe
  onChange: (saved: SavedWardrobe) => void
  onBack: () => void
}

/** The whole outfit worn, in the list after the slots and a separator. */
const OUTFITS = "outfits"
const OUTFITS_LABEL = "Ma tenue"

export const WardrobeScreen = ({ slots, collections, defaults, createPreview, owned, saved, onChange, onBack }: WardrobeScreenProps) => {
  /** The element chosen on the left: a slot, or the outfits. */
  const [element, setElement] = useState(slots[0] ?? OUTFITS)
  /** In the outfits, the collection opened; `null` while they are listed. */
  const [openedId, setOpenedId] = useState<string | null>(null)
  /** Whether taking everything off is asked of the player. */
  const [asked, setAsked] = useState(false)
  const canvas = useRef<HTMLCanvasElement>(null)

  const look: Look = { ...defaults, ...saved.look }
  const owns = (piece: string) => canWear(piece, owned)
  const same = (other: Look) => slots.every((slot) => other[slot] === look[slot])

  /** The slot chosen on the left, `null` for the outfits: the soldier is framed on it. */
  const slot = element === OUTFITS ? null : element

  const { preview, failed } = useSoldierPreview(createPreview, look, canvas, slot)
  // What the player settled on goes to the server with its picture.
  useLookSync(preview, look)

  const pieces = collections.flatMap((c) => c.pieces)
  const mine = pieces.filter(({ id }) => owns(id))
  const myCollections = collections.filter(({ pieces: ofCollection }) => ofCollection.some(({ id }) => owns(id)))

  /** The bare soldier: nothing in any slot. */
  const empty = (): Look => Object.fromEntries(slots.map((id) => [id, ""]))
  const bare = same(empty())
  const wear = (slot: string, piece: string) =>
    onChange({
      ...saved,
      look: { ...look, [slot]: piece },
    })
  const takeAll = () => onChange({ ...saved, look: empty() })

  const opened = openedId ? (myCollections.find((c) => c.id === openedId) ?? null) : null
  // The title says where one stands: the element chosen, and the collection opened in the outfits.
  const heading = slot ? (SLOT_LABELS[slot] ?? slot) : opened ? `${OUTFITS_LABEL} · ${shortName(opened.name)}` : OUTFITS_LABEL

  const tabs = [
    ...slots.map((id) => {
      const label = SLOT_LABELS[id] ?? id
      const worn = fullLook(look)[id]!

      return {
        value: id,
        label,
        icon: look[id] ? <PictureLayers className="ui-layers--small" layers={closeUpLayers(id, worn)} /> : <span className="wardrobe__blank" />,
        content: (
          <WardrobePieces
            slot={id}
            worn={look[id] ?? ""}
            pieces={sortPieces(
              mine.filter(({ slot }) => slot === id),
              { slot: id, defaults, owned },
            )}
            createPreview={createPreview}
            onWear={(piece) => wear(id, piece)}
          />
        ),
      }
    }),
    {
      value: OUTFITS,
      label: OUTFITS_LABEL,
      icon: <PictureLayers className="ui-layers--small ui-layers--bust" layers={lookLayers(look)} />,
      content: (
        <WardrobeOutfits
          slots={slots}
          collections={myCollections}
          opened={opened}
          owned={owned}
          look={look}
          onOpen={setOpenedId}
          onWear={(worn) => onChange({ ...saved, look: worn })}
        />
      ),
    },
  ]

  return (
    <PageScreen title="VESTIAIRE" subtitle={heading} full fill onBack={() => (opened ? setOpenedId(null) : onBack())}>
      <div className="dressing-room">
        <WardrobeStage canvasRef={canvas} onTurn={(angle) => preview?.turn(angle)}>
          <PreviewState state={failed ? "failed" : preview ? "ready" : "loading"} />
        </WardrobeStage>
        <BaseTabs
          tabs={tabs}
          value={element}
          onValueChange={(value) => {
            setElement(value)
            setOpenedId(null)
          }}
        />
        {/* Under the list, after « Ma tenue »: the whole outfit comes off, once the player has said so. */}
        <Button className="dressing-room__take-all" disabled={bare} onClick={() => setAsked(true)}>
          TOUT RETIRER
        </Button>
        {asked && (
          <ConfirmDialog
            title="TOUT RETIRER ?"
            message="Chaque pièce de votre tenue sera retirée : il restera le soldat sans rien sur lui."
            confirmLabel="TOUT RETIRER"
            onConfirm={() => {
              setAsked(false)
              takeAll()
            }}
            onCancel={() => setAsked(false)}
          />
        )}
      </div>
    </PageScreen>
  )
}
