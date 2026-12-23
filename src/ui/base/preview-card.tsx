import { PreviewCard } from '@base-ui/react/preview-card'

/** @param {{ trigger: string, description: string }} props */
export function BasePreviewCard({ trigger, description }: { trigger: string; description: string }) {
  return (
    <PreviewCard.Root>
      <PreviewCard.Trigger href="#" className="bui-link">
        {trigger}
      </PreviewCard.Trigger>
      <PreviewCard.Portal>
        <PreviewCard.Positioner className="bui-positioner" sideOffset={6}>
          <PreviewCard.Popup className="bui-floating bui-popup bui-popup--text ui-panel">
            {description}
          </PreviewCard.Popup>
        </PreviewCard.Positioner>
      </PreviewCard.Portal>
    </PreviewCard.Root>
  )
}
