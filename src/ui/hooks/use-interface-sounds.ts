import { useEffect } from 'react'

const CONTROLS =
  'button, [role="button"], [role="tab"], [role="switch"], [role="option"], [role="slider"], a[href]'

/**
 * Sounds of every menu, listened for on the whole document so that no screen
 * has to ask for them.
 */
export function useInterfaceSounds(
  player: { playInterfaceSound(id: string): void } | null,
) {
  useEffect(() => {
    if (!player) return undefined
    let hovered: Element | null = null
    const controlOf = (event: Event) =>
      event.target instanceof Element ? event.target.closest(CONTROLS) : null
    const click = (event: Event) => {
      if (controlOf(event)) player.playInterfaceSound('ui-click')
    }
    const hover = (event: Event) => {
      const control = controlOf(event)
      if (control && control !== hovered) {
        player.playInterfaceSound('ui-hover')
      }
      hovered = control
    }
    const change = (event: Event) => {
      // Typing in the chat is not a menu being changed.
      if (
        event.target instanceof Element &&
        event.target.closest('.chat-box')
      ) {
        return
      }
      player.playInterfaceSound('ui-change')
    }
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') player.playInterfaceSound('ui-back')
    }
    document.addEventListener('click', click, true)
    document.addEventListener('pointerover', hover, true)
    document.addEventListener('input', change, true)
    document.addEventListener('keydown', key, true)
    return () => {
      document.removeEventListener('click', click, true)
      document.removeEventListener('pointerover', hover, true)
      document.removeEventListener('input', change, true)
      document.removeEventListener('keydown', key, true)
    }
  }, [player])
}
