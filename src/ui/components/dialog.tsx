import { Dialog as BaseDialog } from '@base-ui/react/dialog'
import { useRef } from 'react'
import { classNames } from './class-names.ts'
import { Heading } from './heading.tsx'

/**
 * Modal dialog or sheet on Base UI: the page behind is inert and focus stays
 * inside. It is open while mounted; the caller renders it conditionally. Focus
 * goes to the `[data-autofocus]` element (else the first focusable one) and
 * returns where it was on unmount.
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
}: {
    title: React.ReactNode
    subtitle?: React.ReactNode
    tone?: 'default' | 'victory' | 'defeat'
    placement?: 'center' | 'right' | 'left' | 'bottom'
    wide?: boolean
    onClose?: () => void
    children?: React.ReactNode
  }) {
  const popupRef = useRef(null)

  return (
    <BaseDialog.Root
      open
      disablePointerDismissal
      onOpenChange={(open) => {
        if (!open) onClose?.()
      }}
    >
      <BaseDialog.Portal>
        <BaseDialog.Backdrop className="ui-backdrop" />
        <BaseDialog.Popup
          ref={popupRef}
          className={classNames(
            'ui-dialog',
            'ui-panel',
            `ui-dialog--${placement}`,
            wide && 'ui-dialog--wide',
          )}
          aria-modal="true"
          initialFocus={() =>
            popupRef.current?.querySelector('[data-autofocus]') ?? true
          }
        >
          <BaseDialog.Title render={<div />}>
            <Heading title={title} tone={tone} />
          </BaseDialog.Title>
          {subtitle && (
            <BaseDialog.Description className="ui-heading__subtitle">
              {subtitle}
            </BaseDialog.Description>
          )}
          {children}
        </BaseDialog.Popup>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  )
}
