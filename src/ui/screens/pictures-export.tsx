/*
 * Development alone: the page `?pictures` renders the pictures of the
 * wardrobe once, with the game's own renderer, and writes them where asked.
 * The owner then serves the folder, or puts it on a CDN. The attachments of
 * the weapons are drawn there too, each alone as the weapon's vignette shows
 * a weapon: their pictures go under the folder the game serves.
 */
import { useEffect, useRef, useState } from "react"
import { Button } from "@/ui/components/button"
import { ATTACHMENT_PICTURES } from "@/game/weapons/attachments"
import { KINGDOM_ARMS } from "@/game/data/kingdom-arms"
import { BODY_PICTURE_NAME, PICTURE_LOOKS, PICTURES_FOLDER } from "@/game/data/wardrobe-pictures"
import type { ModelShowcase } from "@/game/render/model-showcase"
import { Screen } from "@/ui/components/screen"
import { useLivePreview } from "@/ui/hooks/use-live-preview"
import { picturesRendered, type RenderedPicture } from "@/ui/screens/pictures-rendered"
import type { SoldierPreview } from "@/ui/hooks/use-soldier-preview"

export interface PicturesExportProps {
  createPreview: ((canvas: HTMLCanvasElement) => Promise<SoldierPreview>) | undefined
  /** A showcase of the models, to draw the attachments; absent, none is drawn. */
  createShowcase?: (canvas: HTMLCanvasElement) => Promise<ModelShowcase>
}

/** Where the pictures of the attachments go, under the folder picked. */
export const ATTACHMENTS_FOLDER = "assets/pictures/attachments"
/** The side of the picture of an attachment, in pixels. */
const ATTACHMENT_SIZE = 256

/** One frame of the page: a showcase draws on its own, before anything of the next frame reads it. */
const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))

const nothing = () => undefined

export const PicturesExport = ({ createPreview, createShowcase }: PicturesExportProps) => {
  const canvas = useRef<HTMLCanvasElement>(null)
  const { preview, failed } = useLivePreview(createPreview, canvas, nothing)
  const [state, setState] = useState("")
  const attachmentCanvas = useRef<HTMLCanvasElement>(null)
  const { preview: showcase } = useLivePreview(createShowcase, attachmentCanvas, nothing)
  const [attachments, setAttachments] = useState<RenderedPicture[]>([])

  useEffect(() => {
    if (!preview) return

    let left = false

    const render = async () => {
      picturesRendered.length = 0

      for (const { name, look } of PICTURE_LOOKS) {
        // The soldier alone keeps its body: a piece is a layer over it, without it.
        const data = await preview
          .thumbnail(look, null, () => !left, name !== BODY_PICTURE_NAME)
          .catch((error: unknown) => {
            console.warn("Cannot render", name, error)
            return ""
          })

        if (left) return

        picturesRendered.push({ name, data })
        setState(`${picturesRendered.length} / ${PICTURE_LOOKS.length}`)
      }
    }

    void render()
    return () => {
      left = true
    }
  }, [preview])

  useEffect(() => {
    if (!showcase) return

    let left = false

    const render = async () => {
      const drawn: RenderedPicture[] = []

      for (const { weapon, file } of ATTACHMENT_PICTURES) {
        const name = `${KINGDOM_ARMS[weapon]?.model ?? weapon}/${file}.png`
        const data = await showcase
          .attachment(weapon, file)
          .then(async () => {
            await nextFrame()
            return attachmentCanvas.current!.toDataURL("image/png")
          })
          .catch((error: unknown) => {
            console.warn("Cannot render", name, error)
            return ""
          })

        if (left) return

        drawn.push({ name, data })
        setAttachments([...drawn])
      }
    }

    void render()
    return () => {
      left = true
      setAttachments([])
    }
  }, [showcase])

  /** Writes `pictures` into `folder` under the root picked, in the browser where a folder can be. */
  const write = async (folder: string, pictures: RenderedPicture[]) => {
    const picker = (window as unknown as { showDirectoryPicker?: () => Promise<FileSystemDirectoryHandle> }).showDirectoryPicker

    if (!picker) return setState("Ce navigateur ne peut pas écrire un dossier.")

    try {
      const root = await picker()

      const picked = await root.getDirectoryHandle(folder, { create: true })

      for (const { name, data } of pictures) {
        const file = await picked.getFileHandle(name, { create: true })

        const writable = await (
          file as unknown as {
            createWritable(): Promise<{
              write(data: Blob): Promise<void>
              close(): Promise<void>
            }>
          }
        ).createWritable()

        await writable.write(await (await fetch(data)).blob())
        await writable.close()
      }

      setState(`${pictures.length} fichiers écrits dans ${folder}.`)
    } catch (error) {
      console.warn("Cannot write the pictures", error)
      setState("L'écriture a échoué.")
    }
  }

  const links = (folder: string, pictures: RenderedPicture[]) =>
    pictures.map(({ name, data }) => (
      <li key={name}>
        {/* Where the browser cannot write a folder, each file goes as a download. */}
        <a href={data} download={`${folder}/${name}`}>
          {name}
        </a>
      </li>
    ))

  return (
    <Screen label="Rendu des aperçus du vestiaire et des accessoires">
      <p className="ui-note" role="status">
        {failed ? "Aucun modèle à dessiner." : preview ? `Aperçus rendus : ${state}` : "Chargement du soldat…"}
      </p>
      <Button disabled={!preview || picturesRendered.length < PICTURE_LOOKS.length} onClick={() => void write(PICTURES_FOLDER, picturesRendered)}>
        ÉCRIRE LES {PICTURE_LOOKS.length} FICHIERS
      </Button>
      <p className="ui-note" role="status">
        {createShowcase
          ? showcase
            ? `Accessoires rendus : ${attachments.length} / ${ATTACHMENT_PICTURES.length}`
            : "Chargement des accessoires…"
          : "Aucun accessoire à dessiner."}
      </p>
      <Button disabled={attachments.length < ATTACHMENT_PICTURES.length} onClick={() => void write(ATTACHMENTS_FOLDER, attachments)}>
        ÉCRIRE LES {ATTACHMENT_PICTURES.length} ACCESSOIRES
      </Button>
      <canvas ref={canvas} style={{ position: "fixed", top: 0, left: -300, width: 256, height: 256 }} aria-hidden="true" />
      <canvas ref={attachmentCanvas} style={{ position: "fixed", top: 0, left: -600, width: ATTACHMENT_SIZE, height: ATTACHMENT_SIZE }} aria-hidden="true" />
      <ul className="ui-list" aria-hidden="true">
        {links(PICTURES_FOLDER, picturesRendered)}
        {links(ATTACHMENTS_FOLDER, attachments)}
      </ul>
    </Screen>
  )
}
