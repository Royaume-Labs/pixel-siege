/**
 * Path data for the HUD icons, drawn on a 24 x 24 grid. A shape with
 * `stroke: true` is outlined with the current colour; any other shape is
 * filled with it.
 */
export const SVG_ICON_SHAPES = Object.freeze({
  sun: [
    { d: 'M12 8a4 4 0 1 0 0 8 4 4 0 1 0 0-8z', stroke: true },
    {
      d: 'M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
      stroke: true,
    },
  ],
  health: [{ d: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z' }],
  shield: [{ d: 'M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z' }],
  character: [
    { d: 'M12 2a5 5 0 1 0 0 10 5 5 0 1 0 0-10z' },
    { d: 'M3 23c0-5 4-9 9-9s9 4 9 9z' },
  ],
  rank: [{ d: 'M5 11l7-6 7 6M5 17l7-6 7 6', stroke: true }],
  rifle: [{ d: 'M1 11h15l3-3h4v4h-2l-1 2h-6l-1 3h-3l-1-3H1z' }],
  pistol: [{ d: 'M3 7h14v4h-5l-1 5H9l-1-5H3z' }],
  grenade: [
    { d: 'M9 2h6v3H9z' },
    { d: 'M12 6a7 7 0 1 0 0 14 7 7 0 1 0 0-14z' },
  ],
  medkit: [
    { d: 'M3 7h18v13H3z', stroke: true },
    { d: 'M10 9h4v3h3v4h-3v3h-4v-3H7v-4h3z' },
  ],
  hatchet: [{ d: 'M11 9h2v13h-2z' }, { d: 'M7 3h7l5 5-3 2-4-4H7z' }],
  star: [
    {
      d: 'M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7L12 17.3 5.8 20.9l1.6-7L2 9.2l7.1-.6z',
    },
  ],
  diamond: [{ d: 'M12 3l9 9-9 9-9-9z' }],
  check: [{ d: 'M5 12l4 4 8-8', stroke: true }],
  plus: [{ d: 'M12 5v14M5 12h14', stroke: true }],
  minus: [{ d: 'M5 12h14', stroke: true }],
  bullets: [{ d: 'M5 9h3v12H5zM10.5 9h3v12h-3zM16 9h3v12h-3z' }],
  arrow: [{ d: 'M12 3l6 17-6-4-6 4z' }],
})
