/*
 * The pictures of the wardrobe: files, rendered once by the game itself (the
 * page `?pictures`, in development) and served by the game or by a CDN. A
 * piece is the soldier wearing it alone, on a transparent ground; a skin is
 * the layers of its pieces, one over the other. The names come from the
 * catalogue: nothing else is kept in sync.
 */
import { collectionOfPiece, fullLook, WARDROBE_COLLECTIONS, WARDROBE_SLOTS, type SoldierLook } from "@/game/data/wardrobe"

/** Where the game keeps the pictures: the folder the export writes, and that it serves itself. */
export const PICTURES_FOLDER = "assets/pictures/wardrobe"

/** The folder the pictures are asked from: `VITE_PICTURES_URL` is the URL of that folder on a CDN, bare files in it (empty, or absent: the game). */
const FOLDER = (import.meta.env?.VITE_PICTURES_URL ?? "").replace(/\/+$/, "") || `/${PICTURES_FOLDER}`

/** The side of a picture, in pixels: declared, so nothing moves while they come. */
export const PICTURE_SIZE = 256

/** The set of pictures on the bucket: the first 8 hex of its sha256, on every URL. The CDN keeps a bare URL four hours; a new version is asked at once. The owner of the pictures bumps it with each new set, the `?pictures` page rendering it. */
export const PICTURES_VERSION = "06b3d236"

/** A file of the folder, its version on it. */
const pictured = (name: string) => `${FOLDER}/${name}?v=${PICTURES_VERSION}`

/** The bare soldier, under every piece. */
export const BODY_PICTURE_NAME = "body.png"
export const BODY_PICTURE = pictured(BODY_PICTURE_NAME)

/** `piece-<piece>.png`, or `null` for a piece the catalogue does not have. */
export const piecePictureName = (piece: string): string | null => (collectionOfPiece(piece) ? `piece-${piece}.png` : null)

export const piecePicture = (piece: string): string | null => {
  const name = piecePictureName(piece)

  return name ? pictured(name) : null
}

/** Every piece of the catalogue, once, with its slot: what the export renders. */
export const PICTURE_PIECES: readonly {
  id: string
  slot: string
}[] = WARDROBE_COLLECTIONS.flatMap(({ pieces }) => pieces.map(({ id, slot }) => ({ id, slot })))

const BARE = () => Object.fromEntries(WARDROBE_SLOTS.map((slot) => [slot, ""]))

/** The look that renders a file: the bare soldier, wearing `piece` alone. */
export const PICTURE_LOOKS: readonly {
  name: string
  look: SoldierLook
}[] = [
  { name: BODY_PICTURE_NAME, look: BARE() },
  ...PICTURE_PIECES.flatMap(({ id, slot }) => {
    const name = piecePictureName(id)

    return name
      ? [
          {
            name,
            look: { ...BARE(), [slot]: id },
          },
        ]
      : []
  }),
]

/** The slots from the layer worn under the others to the one over all: what is carried on the back first. */
const LAYER_ORDER = [...WARDROBE_SLOTS].sort((a, b) => Number(a !== "back") - Number(b !== "back"))

export interface PictureLayer {
  src: string
  /** What the frame shows when `src` is missing on the folder. */
  fallback?: string
}

/** The bare soldier framed on `slot`: `body-<slot>.png`, the back one seen from behind. */
export const bodyPictureName = (slot: string) => `body-${slot}.png`

export const bodyPicture = (slot: string) => pictured(bodyPictureName(slot))

/**
 * Pieces of the back the page `?pictures` cannot frame alone, seen from
 * behind as the body is: no close-up was rendered, and none is asked for.
 */
export const NO_CLOSE_UP: ReadonlySet<string> = new Set([
  "back_02",
  "back_07",
  "gendarmerie_back_02",
  "bots_back_01",
  "bots_back_03",
  "samurai_back_03",
  "survivors_back_02",
  "guardians_back_01",
  "elementals_back_01",
  "rainette_back_05",
  "rainette_back_06",
])

/** `closeup-<piece>.png`, the piece alone on the camera of its slot, to stack over its `bodyPicture`; `null` for a piece the catalogue does not have, or one of `NO_CLOSE_UP`. */
export const closeUpPictureName = (piece: string): string | null => (!NO_CLOSE_UP.has(piece) && collectionOfPiece(piece) ? `closeup-${piece}.png` : null)

export const closeUpPicture = (piece: string): string | null => {
  const name = closeUpPictureName(piece)

  return name ? pictured(name) : null
}

/** The close-ups are a set apart, rendered after the whole soldier: while one is missing on the folder, its card shows the whole soldier. */
export const bodyLayers = (slot: string): PictureLayer[] => [{ src: bodyPicture(slot), fallback: BODY_PICTURE }]

/** The soldier bare, framed on `slot`; `piece` over it, close as the body is. */
export const closeUpLayers = (slot: string, piece: string): PictureLayer[] => {
  const close = closeUpPicture(piece)
  const whole = piecePicture(piece)

  return close && whole
    ? [
        { src: bodyPicture(slot), fallback: BODY_PICTURE },
        { src: close, fallback: whole },
      ]
    : []
}

/** The layers of a look, each piece on its own, over the soldier. */
export const lookLayers = (look: SoldierLook): PictureLayer[] => {
  const worn = fullLook(look)

  return [
    { src: BODY_PICTURE },
    ...LAYER_ORDER.flatMap((slot) => {
      const src = piecePicture(worn[slot] ?? "")

      return src ? [{ src }] : []
    }),
  ]
}

/** The soldier wearing `piece` alone, as a list of pieces shows it. */
export const pieceLayers = (piece: string): PictureLayer[] => {
  const src = piecePicture(piece)

  return src
    ? [
        { src: BODY_PICTURE },
        { src },
      ]
    : []
}
