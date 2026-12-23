import { Panel } from './panel.tsx'

/**
 * Checklist of the current wave's objectives.
 *
 * @param {{ tasks: { label: string, done: boolean }[] }} props
 */
export function ObjectivesPanel({ tasks }: { tasks: { label: string; done: boolean }[] }) {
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
