export interface InteractPromptProps {
  /** Key to press; none for a message that only informs. */
  keyName?: string
  /** What the key does. */
  label: string
  /** What it does it to. */
  detail?: string
}

/** The key and its action, beside the crosshair, small enough to aim past. */
export function InteractPrompt({
  keyName,
  label,
  detail,
}: InteractPromptProps) {
  return (
    <p className="interact-prompt" role="status">
      {keyName && <kbd className="interact-prompt__key">{keyName}</kbd>}
      <span>
        {label}
        {detail && <small className="interact-prompt__detail">{detail}</small>}
      </span>
    </p>
  )
}
