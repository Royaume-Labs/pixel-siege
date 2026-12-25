const FACES = [0, 1, 2, 3].map(
  (face) => `${import.meta.env.BASE_URL}assets/ui/panorama/${face}.jpg`,
)

/**
 * Slowly turning view of the kingdom behind the menus: the four sides of a
 * cube seen from its centre.
 */
export function Panorama() {
  return (
    <div className="panorama" aria-hidden="true">
      <div className="panorama__cube">
        {FACES.map((src, side) => (
          <img
            key={src}
            className="panorama__face"
            src={src}
            alt=""
            style={{
              transform: `rotateY(${side * -90}deg) translateZ(calc(var(--panorama-half) * -1))`,
            }}
          />
        ))}
      </div>
    </div>
  )
}
