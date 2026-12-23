import { Button } from '../components/button.jsx'
import { ControlsList } from '../components/controls-list.jsx'
import { Dialog } from '../components/dialog.jsx'

/** @param {{ onClose: () => void }} props */
export function ControlsSheet({ onClose }) {
  return (
    <Dialog title="COMMANDES" placement="right" onClose={onClose}>
      <ControlsList />
      <Button onClick={onClose}>FERMER</Button>
    </Dialog>
  )
}
