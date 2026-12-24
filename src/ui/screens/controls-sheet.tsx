import { Button } from '../components/button.tsx'
import { ControlsList } from '../components/controls-list.tsx'
import { Dialog } from '../components/dialog.tsx'
import { useSettings } from '../hooks/use-settings.ts'

export interface ControlsSheetProps {
  onClose: () => void
}

export function ControlsSheet({ onClose }: ControlsSheetProps) {
  const [settings] = useSettings()
  return (
    <Dialog title="COMMANDES" placement="right" onClose={onClose}>
      <ControlsList bindings={settings.controls.bindings} />
      <Button onClick={onClose}>FERMER</Button>
    </Dialog>
  )
}
