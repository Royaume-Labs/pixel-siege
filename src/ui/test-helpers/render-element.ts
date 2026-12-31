import { act, type ReactElement } from "react"
import { createRoot } from "react-dom/client"

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean
}

/**
 * Renders a React element into a detached jsdom container for DOM assertions.
 * Only tests that opt into the jsdom environment may call it.
 */
export const renderElement = (
  element: ReactElement,
): {
  container: HTMLElement
  unmount: () => void
} => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  const container = document.createElement("div")
  document.body.appendChild(container)
  const root = createRoot(container)

  act(() => {
    root.render(element)
  })

  return {
    container,
    unmount() {
      act(() => {
        root.unmount()
      })
      container.remove()
    },
  }
}
