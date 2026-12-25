import type { HudZone } from '../screens/hud-types.ts'

const CASTLE =
  'M6 8h8v6h5V8h8v6h2V8h8v6h5V8h8v16h-5v28H33V40q-5-8-10 0v12H11V24H6z'

const PATHS: Readonly<Record<HudZone['kind'], string>> = Object.freeze({
  town: CASTLE,
  castle: CASTLE,
  square: 'M6 14l12 10 10-18 10 18 12-10-5 30H11zM11 48h34v6H11z',
  market:
    'M4 22L10 6h36l6 16q-4 8-10 0q-4 8-10 0q-4 8-10 0q-4 8-10 0q-6 8-8 0zM9 28h6v22H9zM41 28h6v22h-6zM15 38h26v7H15z',
  cathedral: 'M25 2h6v6h5v5h-5v6l13 10v23H32V39h-8v13H12V29l13-10v-6h-5V8h5z',
  military: 'M28 3l7 16 18 2-13 12 4 18-16-9-16 9 4-18L3 21l18-2z',
  industry: 'M4 52V26l14 10V26l14 10V26l14 10V6h8v46z',
  station: 'M14 4h28v36H14zM20 12v10h16V12zM16 42l-8 12h8l5-8h14l5 8h8l-8-12z',
  forest: 'M28 2l16 18h-8l14 16H33v14h-10V36H6l14-16h-8z',
})

/** The emblem of a quarter, in gold. */
export function ZoneIcon({ kind }: { kind: HudZone['kind'] }) {
  return (
    <svg className="zone-icon" viewBox="0 0 56 56" aria-hidden="true">
      <path d={PATHS[kind]} />
    </svg>
  )
}
