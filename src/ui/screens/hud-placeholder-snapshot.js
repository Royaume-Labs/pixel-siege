/**
 * Placeholder HUD snapshot shown until the game-facing HUD bridge publishes
 * live data. Every value is display copy or a neutral sample: no gameplay
 * rule is computed here.
 */
export const HUD_PLACEHOLDER_SNAPSHOT = Object.freeze({
  compass: { heading: 345 },
  clock: { time: '17:42' },
  zone: { name: 'Outpost A-3' },
  objectives: {
    operation: 'Opération : Frontière Nord',
    main: { label: 'Sécuriser le point de contrôle' },
    tasks: [
      { label: 'Éliminer les ennemis (0/12)', done: false },
      { label: 'Capturer la zone', done: false },
    ],
  },
  player: { name: 'Recrue', level: 24, rank: 2, xp: 12460, xpNext: 18000 },
  vitals: {
    health: { current: 100, max: 100 },
    armor: { current: 100, max: 100 },
  },
  weapon: {
    name: 'M4A1',
    icon: 'rifle',
    magazine: 30,
    reserve: 120,
    fireMode: 'Auto',
  },
  hotbar: {
    activeSlot: 0,
    items: [
      { id: 'rifle', name: 'M4A1', icon: 'rifle' },
      { id: 'pistol', name: 'Pistolet', icon: 'pistol' },
      {
        id: 'grenade',
        name: 'Grenade',
        icon: 'grenade',
        count: 3,
        stackable: true,
      },
      {
        id: 'medkit',
        name: 'Trousse de soin',
        icon: 'medkit',
        count: 2,
        stackable: true,
      },
      { id: 'hatchet', name: 'Hachette', icon: 'hatchet' },
    ],
  },
  minimap: {
    objectives: [{ x: -0.5, y: -0.6 }],
    enemies: [
      { x: 0.55, y: -0.3 },
      { x: -0.4, y: 0.6 },
    ],
  },
  crosshair: { spread: 0.2 },
})
