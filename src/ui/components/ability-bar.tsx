/**
 * Ability keys, highlighted when ready and dimmed while cooling down.
 *
 * @param {{
 *   abilities: { key: string, label: string, cooldown: number }[],
 * }} props `cooldown` is the remaining time in seconds, 0 when ready.
 */
export function AbilityBar({ abilities }: {
    abilities: { key: string; label: string; cooldown: number }[]
  }) {
  return (
    <ul className="ability-bar" aria-label="Capacités">
      {abilities.map((ability) => {
        const ready = ability.cooldown <= 0
        return (
          <li
            key={ability.key}
            className={`ui-panel ability-bar__item ability-bar__item--${ready ? 'ready' : 'cooling'}`}
          >
            <kbd className="ability-bar__key">{ability.key}</kbd>
            <span>
              {ability.label}
              {!ready && ` ${ability.cooldown.toFixed(1)}s`}
            </span>
          </li>
        )
      })}
    </ul>
  )
}
