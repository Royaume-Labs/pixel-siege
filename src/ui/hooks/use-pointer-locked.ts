import { useSyncExternalStore } from "react"

const subscribe = (onChange: () => void) => {
  document.addEventListener("pointerlockchange", onChange)
  return () => document.removeEventListener("pointerlockchange", onChange)
}

const locked = () => !!document.pointerLockElement

/** Whether the mouse is held by the game. */
export const usePointerLocked = () => {
  return useSyncExternalStore(subscribe, locked)
}
