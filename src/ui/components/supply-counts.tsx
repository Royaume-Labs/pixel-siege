export interface SupplyCountsProps {
  grenade: number
  medkit: number
  grenadeKey: string
  medkitKey: string
}

/** The grenades and medkits carried, with their keys, above the weapons. */
export const SupplyCounts = ({ grenade, medkit, grenadeKey, medkitKey }: SupplyCountsProps) => {
  const slots = [
    ["Grenades", "/assets/ui/stations/grenade.png", grenade, grenadeKey],
    ["Soins", "/assets/ui/stations/medkit.png", medkit, medkitKey],
  ] as const
  return (
    <ul className="supplies">
      {slots.map(([label, image, count, key]) => (
        <li key={label} className={`supplies__slot hud-frame ${count ? "" : "is-empty"}`} aria-label={`${label} : ${count}`}>
          <img src={image} alt="" />
          <strong className="hud-figure">{count}</strong>
          <kbd>{key}</kbd>
        </li>
      ))}
    </ul>
  )
}
