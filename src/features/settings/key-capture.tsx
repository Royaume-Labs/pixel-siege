import { useEffect, useId, useState } from "react"
import { keyLabel } from "@/lib/key-label"
import { Button } from "@/components/ui/button"
import { Kbd } from "@/components/ui/kbd"

export interface KeyCaptureProps {
  keys: readonly string[]
  onChange: (keys: readonly string[]) => void
  label: string
}

/** The keys of a binding as caps; pressed, the next key pressed takes the binding, and Escape leaves it as it was. */
export const KeyCapture = ({ keys, onChange, label }: KeyCaptureProps) => {
  const [listening, setListening] = useState(false)
  const name = useId()

  useEffect(() => {
    if (!listening) return
    const press = (event: KeyboardEvent) => {
      // Taken before anything else hears it: the key is for the binding alone.
      event.preventDefault()
      event.stopPropagation()
      setListening(false)
      if (event.key !== "Escape") onChange([keyLabel(event.key)])
    }
    window.addEventListener("keydown", press, true)
    return () => window.removeEventListener("keydown", press, true)
  }, [listening, onChange])

  return (
    <Button
      variant="secondary"
      size="sm"
      aria-labelledby={name}
      aria-pressed={listening}
      onClick={() => setListening(true)}
      onBlur={() => setListening(false)}
      className="w-full"
    >
      <span id={name} className="sr-only">
        {label}
      </span>
      {listening ? <span className="animate-blink text-roy">Appuyez sur une touche…</span> : keys.map((key) => <Kbd key={key}>{key}</Kbd>)}
    </Button>
  )
}
