/* The classes and their changes, in the words of the game. */
import type { ProfileAnswer } from "@/ui/hooks/use-profile"

/** Why the server changed no class, as the player reads it; nothing after a change that went through. */
export const classRefusal = (answer: ProfileAnswer): string =>
  answer === "locked"
    ? "Votre niveau ne permet pas ce changement."
    : answer === "empty"
      ? "Ce slot n’a pas de classe."
      : answer === null
        ? "Ce changement est impossible."
        : ""
