import type { HudObjective } from '../screens/hud-types.ts'
import { HudFrame } from './hud-frame.tsx'

const SHAPE = '0,0 298,0 320,22 320,138 306,152 0,152'

export interface ObjectivesPanelProps {
  tasks: HudObjective[]
}

/**
 * Checklist of the current wave's objectives, under its title, in one frame.
 */
export function ObjectivesPanel({ tasks }: ObjectivesPanelProps) {
  return (
    <HudFrame
      as="section"
      className="objectives-panel"
      shape={SHAPE}
      size={[320, 152]}
      aria-label="Objectifs"
    >
      <h2 className="objectives-panel__title">OBJECTIFS</h2>
      <ul>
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
      </ul>
    </HudFrame>
  )
}
