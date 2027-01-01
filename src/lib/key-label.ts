const NAMED: Readonly<Record<string, string>> = {
  " ": "Espace",
  Escape: "Échap",
  Shift: "Maj",
  Control: "Ctrl",
  Alt: "Alt",
  Enter: "Entrée",
  Backspace: "Retour",
  Delete: "Suppr",
  Tab: "Tab",
  ArrowUp: "↑",
  ArrowDown: "↓",
  ArrowLeft: "←",
  ArrowRight: "→",
  Home: "Début",
  End: "Fin",
  PageUp: "Page haut",
  PageDown: "Page bas",
  CapsLock: "Verr. maj",
  ContextMenu: "Menu",
}

/** The name of a key as a cap of the keyboard shows it, in French: a letter alone in capitals. */
export const keyLabel = (key: string) => NAMED[key] ?? (key.length === 1 ? key.toUpperCase() : key)
