import type { Bindings } from '../../shared/constants/controls.ts'
import { CONTROL_GROUPS } from '../controls-labels.ts'
import { useKeyLabels } from '../hooks/use-key-labels.ts'

/** Every binding of the game, one action per line. */
export function ControlsList({ bindings }: { bindings: Bindings }) {
  const label = useKeyLabels()
  return (
    <dl className="ui-list">
      {CONTROL_GROUPS.flatMap((group) => group.actions).map(
        ([action, effect]) => (
          <div key={action}>
            <dt>{effect}</dt>
            <dd>
              <kbd className="ui-kbd">
                {bindings[action].map(label).join(' / ') || '—'}
              </kbd>
            </dd>
          </div>
        ),
      )}
      <div>
        <dt>Regarder</dt>
        <dd>
          <kbd className="ui-kbd">Souris</kbd>
        </dd>
      </div>
      <div>
        <dt>Changer d’arme</dt>
        <dd>
          <kbd className="ui-kbd">Molette</kbd>
        </dd>
      </div>
    </dl>
  )
}
