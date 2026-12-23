import { Button } from '../components/button.tsx'
import { ControlsList } from '../components/controls-list.tsx'
import { Dialog } from '../components/dialog.tsx'

/** @param {{ onClose: () => void }} props */
export function ControlsSheet({ onClose }: { onClose: () => void }) {
  return (
    <Dialog title="COMMANDES" placement="right" onClose={onClose}>
      <ControlsList />
      <Button onClick={onClose}>FERMER</Button>
    </Dialog>
  )
}
