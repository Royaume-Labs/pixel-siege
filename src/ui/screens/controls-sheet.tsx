import { Button } from '../components/button.tsx'
import { ControlsList } from '../components/controls-list.tsx'
import { Dialog } from '../components/dialog.tsx'

export interface ControlsSheetProps {
  onClose: () => void
}

export function ControlsSheet({ onClose }: ControlsSheetProps) {
  return (
    <Dialog title="COMMANDES" placement="right" onClose={onClose}>
      <ControlsList />
      <Button onClick={onClose}>FERMER</Button>
    </Dialog>
  )
}
