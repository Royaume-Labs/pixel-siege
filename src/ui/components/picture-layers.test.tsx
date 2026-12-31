// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest"
import { act } from "react"
import { PictureLayers } from "@/ui/components/picture-layers"
import { renderElement } from "@/ui/test-helpers/render-element"

describe("PictureLayers", () => {
  let rendered: ReturnType<typeof renderElement> | null = null

  afterEach(() => {
    rendered?.unmount()
    rendered = null
  })

  it("shows the whole soldier when the close-up is missing on the folder, and never a broken image", async () => {
    rendered = renderElement(
      <PictureLayers
        layers={[
          { src: "/body-casque.png", fallback: "/body.png" },
          { src: "/closeup-a.png", fallback: "/piece-a.png" },
        ]}
      />,
    )

    for (const image of [...rendered.container.querySelectorAll("img")]) {
      image.dispatchEvent(new Event("error"))
      await act(async () => {})
    }

    expect([...rendered.container.querySelectorAll("img")].map((image) => image.getAttribute("src"))).toEqual(["/body.png", "/piece-a.png"])

    // Nothing stands in for a layer that fails twice: it goes, rather than shows a broken frame.
    rendered.container.querySelector("img")!.dispatchEvent(new Event("error"))
    await act(async () => {})
    expect(rendered.container.querySelectorAll("img")).toHaveLength(1)
  })
})
