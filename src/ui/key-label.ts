export type KeyLayout = Pick<ReadonlyMap<string, string>, "get">

const NAMES: Readonly<Record<string, string>> = {
  Mouse0: "Clic gauche",
  Mouse1: "Clic molette",
  Mouse2: "Clic droit",
  Mouse3: "Souris 4",
  Mouse4: "Souris 5",
  Space: "Espace",
  ShiftLeft: "Maj",
  ShiftRight: "Maj droite",
  ControlLeft: "Ctrl",
  ControlRight: "Ctrl droite",
  AltLeft: "Alt",
  AltRight: "Alt Gr",
  Tab: "Tab",
  Enter: "Entrée",
  Escape: "Échap",
  Backspace: "Retour arrière",
  CapsLock: "Verr. maj",
  ArrowUp: "Flèche haut",
  ArrowDown: "Flèche bas",
  ArrowLeft: "Flèche gauche",
  ArrowRight: "Flèche droite",
}

/** French name of a `KeyboardEvent.code` or `Mouse<button>`. */
export const keyLabel = (code: string, layout?: KeyLayout) => {
  if (NAMES[code]) return NAMES[code]
  // Digit rows print symbols on some layouts: name them by their number.
  const digit = /^Digit(\d)$/.exec(code)

  if (digit) return digit[1]

  const printed = layout?.get(code)

  if (printed) return printed.toUpperCase()

  return code.replace(/^Key/, "").replace(/^Numpad/, "Pavé ")
}
