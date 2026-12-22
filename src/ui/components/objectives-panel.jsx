import { SvgIcon } from './svg-icon.jsx'

const OBJECTIVES_HEADING = 'Objectifs'

/**
 * Objectives panel: heading, operation name, main objective and sub-objectives.
 *
 * @param {{
 *   operation: string,
 *   main: { label: string },
 *   tasks: { label: string, done: boolean }[],
 * }} props
 */
export function ObjectivesPanel({ operation, main, tasks }) {
  return (
    <section className="objectives-panel" aria-label={OBJECTIVES_HEADING}>
      <h2 className="objectives-panel__heading">
        <SvgIcon name="plus" className="objectives-panel__heading-icon" />
        <span>{OBJECTIVES_HEADING}</span>
      </h2>
      <p className="objectives-panel__operation">{operation}</p>
      <p className="objectives-panel__main">
        <SvgIcon name="diamond" className="objectives-panel__diamond" />
        <span>{main.label}</span>
      </p>
      <ul className="objectives-panel__tasks">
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
    </section>
  )
}
