import { useState, useSyncExternalStore } from 'react'

/** Chrome's offer to install the page, kept until the player asks for it. */
interface InstallEvent extends Event {
  prompt(): Promise<unknown>
}

const DISMISSED = 'pixel-siege:install-dismissed'
const STANDALONE = '(display-mode: standalone), (display-mode: fullscreen)'

let offer: InstallEvent | null = null
const listeners = new Set<() => void>()

function setOffer(next: InstallEvent | null) {
  offer = next
  listeners.forEach((listener) => listener())
}

// Listened from the load of the page: the offer can come before any screen.
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    setOffer(event as InstallEvent)
  })
  window.addEventListener('appinstalled', () => setOffer(null))
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** An iPhone or iPad, which installs from the share menu only. */
export function isAppleMobile(agent: string, touchPoints: number) {
  // An iPad says it is a Mac.
  return /iPhone|iPad|iPod/.test(agent) || (agent.includes('Macintosh') && touchPoints > 1)
}

function installed() {
  return (
    Boolean(window.matchMedia?.(STANDALONE).matches) ||
    (
      navigator as Navigator & {
        standalone?: boolean
      }
    ).standalone === true
  )
}

/**
 * How the game can be installed here: `prompt` when the browser offers it,
 * `share` on Apple mobiles, `null` when there is nothing to propose.
 */
export function useInstallPrompt() {
  const event = useSyncExternalStore(
    subscribe,
    () => offer,
    () => null,
  )
  const [dismissed, setDismissed] = useState(() => globalThis.localStorage?.getItem(DISMISSED) === '1')

  let way: 'prompt' | 'share' | null = null

  if (!dismissed && typeof window !== 'undefined' && !installed()) {
    if (event) way = 'prompt'
    else if (isAppleMobile(navigator.userAgent, navigator.maxTouchPoints)) {
      way = 'share'
    }
  }

  return {
    way,
    install() {
      // The browser takes an offer once.
      void event?.prompt().catch((error: unknown) => {
        console.warn('Cannot install', error)
      })
      setOffer(null)
    },
    dismiss() {
      globalThis.localStorage?.setItem(DISMISSED, '1')
      setDismissed(true)
    },
  }
}
