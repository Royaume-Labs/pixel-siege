import { act } from 'react'
import { createRoot } from 'react-dom/client'

/**
 * Renders a React element into a detached jsdom container for DOM assertions.
 * Only tests that opt into the jsdom environment may call it.
 *
 * @param {import('react').ReactElement} element
 * @returns {{ container: HTMLElement, unmount: () => void }}
 */
export function renderElement(element: import('react').ReactElement): { container: HTMLElement; unmount: () => void } {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  const container = document.createElement('div')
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
