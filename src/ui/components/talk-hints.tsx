import type { TalkHint } from "@/ui/components/talk-hints-keys"

export interface TalkHintsProps {
  hints: readonly TalkHint[]
}

/** The keys of the chat and of the voice, small and always there over the run. */
export const TalkHints = ({ hints }: TalkHintsProps) => {
  if (!hints.length) return null

  return (
    <p className="talk-hints">
      {hints.map((hint, index) => (
        <span key={hint.label}>
          {index > 0 && " · "}
          <kbd className="talk-hints__key">{hint.keys}</kbd> {hint.label}
        </span>
      ))}
    </p>
  )
}
