const ASSETS = `${import.meta.env.BASE_URL}assets/ui/lobby/`
/** Places in the street: the first in front, the others behind on each side. */
const PLACES = 4

/** The players of the session walking down the street of the kingdom. */
export function Squad({ names }: { names: readonly string[] }) {
  return (
    <div className="squad">
      <img className="squad__street" src={`${ASSETS}street.jpg`} alt="" />
      <ol className="squad__members" aria-label="Escouade">
        {names.slice(0, PLACES).map((name, place) => (
          <li key={place} className={`squad__member squad__member--${place}`}>
            <span
              className="squad__walk"
              style={{ backgroundImage: `url(${ASSETS}walk.webp)` }}
            />
            <span className="squad__name">{name}</span>
          </li>
        ))}
        {names.length > PLACES && (
          <li className="squad__more">+{names.length - PLACES}</li>
        )}
      </ol>
    </div>
  )
}
