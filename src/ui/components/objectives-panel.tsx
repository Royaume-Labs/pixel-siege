import type { HudObjective } from '../screens/hud-types.ts'
import { Panel } from './panel.tsx'

export interface ObjectivesPanelProps {
  tasks: HudObjective[]
}

/**
 * Checklist of the current wave's objectives.
 */
export function ObjectivesPanel({ tasks }: ObjectivesPanelProps) {
  return (
    <Panel as="ul" className="objectives-panel" aria-label="Objectifs">
      {tasks.map((task) => (
        <li key={task.label} className="objectives-panel__task">
          <input
            type="checkbox"
            className="objectives-panel__checkbox"
            checked={task.done}
            readOnly
            tabIndex={-1}
          />
          <span>{task.label}</span>
        </li>
      ))}
    </Panel>
  )
}
