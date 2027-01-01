/** Asks the browser for the whole screen, or gives it back; refused (asked without a gesture of the player, or not allowed), the promise rejects and nothing changed. */
export const setFullscreen = (on: boolean) => (on ? document.documentElement.requestFullscreen() : document.exitFullscreen())
