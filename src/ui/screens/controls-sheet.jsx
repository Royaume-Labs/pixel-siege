import { Button } from '../components/button.jsx'
import { Dialog } from '../components/dialog.jsx'

const CONTROLS = [
  ['ZQSD / WASD', 'Se déplacer'],
  ['Souris', 'Viser'],
  ['Clic gauche', 'Tirer'],
  ['Espace', 'Sauter'],
  ['Espace ×2', 'Super saut'],
  ['Maj', 'Boost'],
  ['1-9 / Molette', 'Changer d’arme'],
  ['R', 'Recharger'],
  ['E', 'Bouclier'],
  ['F', 'Ouvrir un coffre'],
  ['V', 'Vue 1re / 3e personne'],
  ['Échap / P', 'Pause'],
  ['M', 'Son'],
]

/** @param {{ onClose: () => void }} props */
export function ControlsSheet({ onClose }) {
  return (
    <Dialog title="COMMANDES" placement="right" onClose={onClose}>
      <dl className="menu-screen__controls">
        {CONTROLS.map(([keys, effect]) => (
          <div key={keys}>
            <dt>{effect}</dt>
            <dd>
              <kbd className="ui-kbd">{keys}</kbd>
            </dd>
          </div>
        ))}
      </dl>
      <Button onClick={onClose}>FERMER</Button>
    </Dialog>
  )
}
