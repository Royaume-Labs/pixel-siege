// @vitest-environment jsdom
import { act } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { PICTURE_LOOKS } from "@/game/data/wardrobe-pictures"
import { PicturesExport } from "@/ui/screens/pictures-export"
import { picturesRendered } from "@/ui/screens/pictures-rendered"
import { renderElement } from "@/ui/test-helpers/render-element"

const PICTURE = "data:image/png;base64,one"

describe("PicturesExport", () => {
  let rendered: ReturnType<typeof renderElement> | null = null

  afterEach(() => {
    rendered?.unmount()
    rendered = null
    picturesRendered.length = 0
  })

  it("renders the bare soldier and every piece of the catalogue alone, once each, at the pose of the pictures", async () => {
    const thumbnail = vi.fn(async () => PICTURE)
    rendered = renderElement(
      <PicturesExport
        createPreview={async () => ({
          show: vi.fn(),
          turn: () => {},
          thumbnail,
          dispose: () => {},
        })}
      />,
    )

    expect(document.body.textContent).toContain("Chargement du soldat")
    await act(async () => {})

    expect(thumbnail).toHaveBeenCalledTimes(PICTURE_LOOKS.length)
    // The soldier alone keeps its body: the last file is a piece, a layer without it.
    expect(thumbnail).toHaveBeenLastCalledWith(expect.anything(), null, expect.any(Function), true)
    expect(thumbnail).toHaveBeenNthCalledWith(1, expect.anything(), null, expect.any(Function), false)
    expect(picturesRendered.map(({ name }) => name)).toEqual(PICTURE_LOOKS.map(({ name }) => name))
    expect(document.body.textContent).toContain(`Aperçus rendus : ${PICTURE_LOOKS.length} / ${PICTURE_LOOKS.length}`)
  })

  it("renders nothing without a model to draw with", () => {
    rendered = renderElement(<PicturesExport createPreview={undefined} />)

    expect(document.body.textContent).toContain("Chargement du soldat")
  })
})
