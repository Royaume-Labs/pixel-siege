// @vitest-environment jsdom
import { act } from 'react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { renderElement } from '../test-helpers/render-element.js'
import { Button } from './button.jsx'
import { Dialog } from './dialog.jsx'

describe('Dialog', () => {
  let rendered = null

  beforeAll(() => {
    // jsdom has no modal dialog support.
    HTMLDialogElement.prototype.showModal ??= function () {
      this.open = true
    }
    HTMLDialogElement.prototype.close ??= function () {
      this.open = false
    }
  })

  afterEach(() => {
    rendered?.unmount()
    rendered = null
  })

  function renderDialog(props) {
    rendered = renderElement(
      <Dialog title="PAUSE" subtitle="Partie en cours" {...props}>
        <Button>RECOMMENCER</Button>
        <Button data-autofocus>REPRENDRE</Button>
      </Dialog>,
    )
    return rendered.container.querySelector('dialog')
  }

  function press(dialog, init) {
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
    const textOf = (attribute) =>
      document.getElementById(dialog.getAttribute(attribute)).textContent

    expect(dialog.open).toBe(true)
    expect(dialog.getAttribute('aria-modal')).toBe('true')
    expect(textOf('aria-labelledby')).toBe('PAUSE')
    expect(textOf('aria-describedby')).toBe('Partie en cours')
  })

  it('closes once on Escape and ignores key repeat', () => {
    const onClose = vi.fn()
    const dialog = renderDialog({ onClose })

    press(dialog, { key: 'Escape' })
    press(dialog, { key: 'Escape', repeat: true })
    press(dialog, { key: 'Enter' })

    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('swallows Escape when it cannot be dismissed', () => {
    const dialog = renderDialog()

    expect(press(dialog, { key: 'Escape' }).defaultPrevented).toBe(true)
    expect(dialog.open).toBe(true)
  })

  it('focuses the marked action and gives focus back on unmount', () => {
    const opener = document.body.appendChild(document.createElement('button'))
    opener.focus()

    renderDialog()
    expect(document.activeElement.textContent).toBe('REPRENDRE')

    rendered.unmount()
    rendered = null
    expect(document.activeElement).toBe(opener)
    opener.remove()
  })
})
