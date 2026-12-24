const CONTROLS = [
  ['ZQSD / WASD', 'Se déplacer'],
  ['Souris', 'Viser'],
  ['Clic gauche', 'Tirer'],
  ['Espace', 'Sauter'],
  ['Espace ×2', 'Super saut'],
  ['Maj', 'Boost, maintenir pour sprinter'],
  ['1-9 / Molette', 'Changer d’arme'],
  ['R', 'Recharger'],
  ['F', 'Ramasser une arme, utiliser'],
  ['G', 'Déposer l’arme en main'],
  ['V', 'Vue 1re / 3e personne'],
  ['Échap / P', 'Pause'],
  ['M', 'Son'],
  ['T', 'Tchat (multijoueur)'],
  ['B', 'Parler, maintenir'],
  ['N', 'Activer le tchat vocal'],
]

/** Every binding of the game, one action per line. */
export function ControlsList() {
  return (
    <dl className="ui-list">
      {CONTROLS.map(([keys, effect]) => (
        <div key={keys}>
          <dt>{effect}</dt>
          <dd>
            <kbd className="ui-kbd">{keys}</kbd>
          </dd>
        </div>
      ))}
    </dl>
  )
}
