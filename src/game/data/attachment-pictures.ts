/*
 * The pictures of the attachments: one a part of a redone weapon or an
 * attachment made for it, under
 * `public/assets/pictures/attachments/<model>/<parts|attachments>/<id>.png`,
 * filed as the models are and named as the page `?pictures` writes them,
 * drawn with the game's own renderer as the wardrobe's are, in the
 * three-quarter view of the skins' vignettes; a fire mod from the right,
 * where its selector shows. The game serves them, or a CDN does where
 * `VITE_ATTACHMENT_PICTURES_URL` names the folder.
 */
import { KINGDOM_ARMS } from "@/game/data/kingdom-arms"

/** Where the game keeps the pictures: the folder the export writes, and that it serves itself. */
export const ATTACHMENT_PICTURES_FOLDER = "assets/pictures/attachments"

/** The folder the pictures are asked from: `VITE_ATTACHMENT_PICTURES_URL` is the URL of that folder on a CDN (empty, or absent: the game). */
const FOLDER = (import.meta.env?.VITE_ATTACHMENT_PICTURES_URL ?? "").replace(/\/+$/, "") || `/${ATTACHMENT_PICTURES_FOLDER}`

/** The picture of what stands at `file` under the weapon's folder of models; the weapon's own name where it has no model. */
export const attachmentPicture = (weapon: string, file: string): string => `${FOLDER}/${KINGDOM_ARMS[weapon]?.model ?? weapon}/${file}.png`
