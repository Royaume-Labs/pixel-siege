import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { ICON_NAMES, PixelIcon } from "@/components/icons/pixel-icon"

describe("the icons", () => {
  it("each name is an icon of the interface, drawn in squares", () => {
    for (const name of ICON_NAMES) {
      const html = renderToStaticMarkup(createElement(PixelIcon, { name }))
      expect(html, name).toMatch(/^<svg[^>]*class="[^"]*lucide-[^"]*"[^>]*>.+<\/svg>$/)
      expect(html, name).toContain('shape-rendering="crispEdges"')
      expect(html, name).toContain("<rect")
    }
  })

  it("is drawn by the current colour, so a text class colours it", () => {
    const html = renderToStaticMarkup(createElement(PixelIcon, { name: "check", className: "text-roy" }))
    expect(html).toContain('fill="currentColor"')
    expect(html).toContain("text-roy")
    expect(html).toContain("size-[calc(16*var(--ui-unit))]")
  })

  it("is named for whoever cannot see it when it has a title", () => {
    const html = renderToStaticMarkup(createElement(PixelIcon, { name: "check", title: "Acquis" }))
    expect(html).toContain('role="img"')
    expect(html).toContain("<title>Acquis</title>")
    expect(html).not.toContain('aria-hidden="true"')
  })
})
