// @vitest-environment jsdom
import { act, JSX } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderElement } from '../test-helpers/render-element.ts'
import { Button } from './button.tsx'
import { Dialog } from './dialog.tsx'

describe('Dialog', () => {
  let rendered: { unmount: any; container?: HTMLElement } | null = null

  afterEach(() => {
    rendered?.unmount()
    rendered = null
  })

  function renderDialog(props: (JSX.IntrinsicAttributes & { title: React.ReactNode; subtitle?: React.ReactNode; tone?: "default" | "victory" | "defeat"; placement?: "center" | "right" | "left" | "bottom"; wide?: boolean; onClose?: () => void; children?: React.ReactNode }) | undefined) {
    rendered = renderElement(
      <Dialog title="PAUSE" subtitle="Partie en cours" {...props}>
        <Button>RECOMMENCER</Button>
        <Button data-autofocus>REPRENDRE</Button>
      </Dialog>,
    )
    return document.querySelector('[role="dialog"]')
  }

  function press(dialog: Element | null, init: KeyboardEventInit | undefined) {
    const event = new KeyboardEvent('keydown', {
      bubbles: true,
      cancelable: true,
      ...init,
    })
    act(() => {
      dialog.dispatchEvent(event)
    })
    return event
  }

  it('opens as a modal named and described by its heading', () => {
    const dialog = renderDialog()
    const textOf = (attribute: string) =>
      document.getElementById(dialog.getAttribute(attribute)).textContent

    expect(dialog.getAttribute('aria-modal')).toBe('true')
    expect(textOf('aria-labelledby')).toBe('PAUSE')
    expect(textOf('aria-describedby')).toBe('Partie en cours')
  })

  it('asks to close on Escape', () => {
    const onClose = vi.fn()
    const dialog = renderDialog({ onClose })

    press(dialog, { key: 'Enter' })
    press(dialog, { key: 'Escape' })

    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('stays open on Escape when it cannot be dismissed', () => {
    const dialog = renderDialog()

    press(dialog, { key: 'Escape' })

    expect(dialog.isConnected).toBe(true)
  })

  it('focuses the marked action and gives focus back on unmount', async () => {
    const opener = document.body.appendChild(document.createElement('button'))
    opener.focus()

    renderDialog()
    await vi.waitFor(() =>
      expect(document.activeElement.textContent).toBe('REPRENDRE'),
    )

    rendered.unmount()
    rendered = null
    await vi.waitFor(() => expect(document.activeElement).toBe(opener))
    opener.remove()
  })
})
