export interface SupplyCountsProps {
  grenade: number
  medkit: number
  grenadeKey: string
  medkitKey: string
}

/** The grenades and medkits carried, above the weapons. */
export function SupplyCounts({
  grenade,
  medkit,
  grenadeKey,
  medkitKey,
}: SupplyCountsProps) {
  const slots = [
    [
      'Grenades',
      '/assets/models/weapons/previews/icons/flashbang.png',
      grenade,
      grenadeKey,
    ],
    ['Soins', '/assets/ui/stations/medkit.png', medkit, medkitKey],
  ] as const
  return (
    <ul className="supplies">
      {slots.map(([label, image, count, key]) => (
        <li
          key={label}
          className={count ? 'supplies__slot' : 'supplies__slot is-empty'}
          aria-label={`${label} : ${count}`}
        >
          <img src={image} alt="" />
          <strong>{count}</strong>
          <kbd>{key}</kbd>
        </li>
      ))}
    </ul>
  )
}
