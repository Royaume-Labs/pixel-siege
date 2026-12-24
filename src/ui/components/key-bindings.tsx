import { useEffect, useState } from 'react'
import { DEFAULT_BINDINGS } from '../../shared/constants/controls.ts'
import type {
  BindableAction,
  Bindings,
} from '../../shared/constants/controls.ts'
import { CONTROL_GROUPS } from '../controls-labels.ts'
import { useKeyLabels } from '../hooks/use-key-labels.ts'
import { rebind } from '../rebind.ts'
import { Button } from './button.tsx'

/** Keys offered per action. */
const SLOTS = [0, 1]

export interface KeyBindingsProps {
  bindings: Bindings
  onChange: (bindings: Bindings) => void
}

/** Every action with its keys; click a key, then press the new one. */
export function KeyBindings({ bindings, onChange }: KeyBindingsProps) {
  const label = useKeyLabels()
  const [capture, setCapture] = useState<{
    action: BindableAction
    slot: number
  } | null>(null)

  useEffect(() => {
    if (!capture) return undefined
    const { action, slot } = capture
    const swallow = (event: Event) => {
      event.preventDefault()
      event.stopPropagation()
    }
    // The click that follows the captured button must not press anything.
    const swallowClick = () => {
      for (const type of ['click', 'auxclick', 'contextmenu']) {
        window.addEventListener(type, swallow, { capture: true, once: true })
        setTimeout(() => window.removeEventListener(type, swallow, true), 300)
      }
    }
    const take = (code: string | null) => {
      if (code !== undefined) onChange(rebind(bindings, action, slot, code))
      setCapture(null)
    }
    const onKey = (event: KeyboardEvent) => {
      // Captured first: Escape must not also leave the screen.
      swallow(event)
      if (event.code === 'Escape') setCapture(null)
      else if (event.code === 'Delete') take(null)
      else take(event.code)
    }
    const onMouse = (event: MouseEvent) => {
      swallow(event)
      swallowClick()
      take(`Mouse${event.button}`)
    }
    window.addEventListener('keydown', onKey, true)
    window.addEventListener('mousedown', onMouse, true)
    return () => {
      window.removeEventListener('keydown', onKey, true)
      window.removeEventListener('mousedown', onMouse, true)
    }
  }, [capture, bindings, onChange])

  return (
    <>
      <p className="ui-note">
        Cliquez sur une touche puis appuyez sur la nouvelle. Échap annule, Suppr
        efface. Une touche ne sert qu’à une action.
      </p>
      {CONTROL_GROUPS.map((group) => (
        <section key={group.title} className="ui-bindings">
          <h3 className="ui-note">{group.title}</h3>
          {group.actions.map(([action, effect]) => (
            <div key={action} className="ui-bindings__row">
              <span>{effect}</span>
              {SLOTS.map((slot) => {
                const waiting =
                  capture?.action === action && capture.slot === slot
                const code = bindings[action][slot]
                return (
                  <button
                    key={slot}
                    type="button"
                    className="ui-kbd ui-bindings__key"
                    aria-label={`${effect}, touche ${slot + 1}`}
                    aria-pressed={waiting}
                    onClick={() => setCapture({ action, slot })}
                  >
                    {waiting ? '…' : code ? label(code) : '—'}
                  </button>
                )
              })}
            </div>
          ))}
        </section>
      ))}
      <Button onClick={() => onChange(DEFAULT_BINDINGS)}>
        TOUCHES PAR DÉFAUT
      </Button>
    </>
  )
}
