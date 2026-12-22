import { SvgIcon } from './svg-icon.jsx'

/**
 * Time of day and zone name, shown in dark panels at the top right.
 *
 * @param {{ time: string, zoneName: string }} props
 */
export function TimeZoneBar({ time, zoneName }) {
  return (
    <div className="time-zone-bar">
      <div className="time-zone-bar__panel time-zone-bar__time">
        <SvgIcon name="sun" className="time-zone-bar__icon" />
        <span>{time}</span>
      </div>
      <div className="time-zone-bar__panel time-zone-bar__zone">{zoneName}</div>
    </div>
  )
}
