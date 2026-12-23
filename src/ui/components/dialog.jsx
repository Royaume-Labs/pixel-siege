import { useId, useLayoutEffect, useRef } from 'react'
import { classNames } from './class-names.js'
import { Heading } from './heading.jsx'

/**
 * Modal dialog or sheet on the native `<dialog>`: the page behind is inert and
 * focus stays inside. It is open while mounted; the caller renders it
 * conditionally. Focus goes to the `[data-autofocus]` element (else the first
 * focusable one) and returns where it was on unmount.
 *
 * Without `onClose` the dialog cannot be dismissed: Escape does nothing.
 *
 * @param {{
 *   title: React.ReactNode,
 *   subtitle?: React.ReactNode,
 *   tone?: 'default' | 'victory' | 'defeat',
 *   placement?: 'center' | 'right' | 'left' | 'bottom',
 *   wide?: boolean,
 *   onClose?: () => void,
 *   children?: React.ReactNode,
 * }} props
 */
export function Dialog({
  title,
  subtitle,
  tone,
  placement = 'center',
  wide = false,
  onClose,
  children,
}) {
  const dialogRef = useRef(null)
  const titleId = useId()
  const subtitleId = useId()

  useLayoutEffect(() => {
    const dialog = dialogRef.current
    const previousFocus = document.activeElement
    dialog.showModal()
    dialog.querySelector('[data-autofocus]')?.focus()

    return () => {
      dialog.close()
      previousFocus?.focus()
    }
  }, [])

  // Handled on keydown: the browser closes a dialog on a repeated Escape even
  // when its `cancel` event is prevented.
  function handleKeyDown(event) {
    if (event.key !== 'Escape') return
    event.preventDefault()
    if (!event.repeat) onClose?.()
  }

  // Other close requests, such as the Android back gesture.
  function handleCancel(event) {
    event.preventDefault()
    onClose?.()
  }

  return (
    <dialog
      ref={dialogRef}
      className={classNames(
        'ui-dialog',
        'ui-panel',
        `ui-dialog--${placement}`,
        wide && 'ui-dialog--wide',
      )}
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={subtitle ? subtitleId : undefined}
      onKeyDown={handleKeyDown}
      onCancel={handleCancel}
    >
      <Heading
        title={title}
        subtitle={subtitle}
        tone={tone}
        titleId={titleId}
        subtitleId={subtitleId}
      />
      {children}
    </dialog>
  )
}
