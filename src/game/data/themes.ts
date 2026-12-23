import { deepFreeze } from '../../shared/utils/deep-freeze.ts'

/**
 * @typedef {object} ThemeDefinition
 * @property {string} id Stable identifier, also used by the weather and world builders.
 * @property {string} name Display name (French).
 * @property {number} sky Hex colour (0xRRGGBB) of the sky and hemisphere light.
 * @property {number} fog Hex colour (0xRRGGBB) of the fog.
 * @property {number} fogD Base exponential fog density.
 * @property {number} sun Hex colour (0xRRGGBB) of the directional light.
 * @property {number} sunI Directional light intensity.
 * @property {number} hemi Hemisphere light intensity.
 * @property {readonly string[]} ground CSS colours of the ground texture palette.
 * @property {string} road CSS colour of roads and building floors.
 * @property {readonly string[]} walls CSS colours of the wall palette.
 * @property {number} trim Hex colour (0xRRGGBB) of structural accents.
 * @property {number} accent Hex colour (0xRRGGBB) of emissive accents.
 * @property {'dust'|'rain'|'snow'|'spores'} weather Weather variant driven by the theme.
 * @property {boolean} ember Present in the legacy table but never read.
 */

/**
 * Environment themes, in the legacy order. The legacy `themeFor(seed)` picks
 * the theme with `seed % THEMES.length`; the selection logic is not data and
 * belongs to the world generator.
 *
 * @type {readonly ThemeDefinition[]}
 */
export const THEMES: readonly ThemeDefinition[] = deepFreeze([
  {
    id: 'ruins',
    name: 'CITÉ EN RUINE',
    sky: 0xc47a55,
    fog: 0xc47a55,
    fogD: 0.0085,
    sun: 0xffc38a,
    sunI: 1.9,
    hemi: 0.85,
    ground: ['#5c5560', '#4c4652', '#6a6270', '#3e3946', '#574a45'],
    road: '#35313b',
    walls: ['#8b8492', '#746e7e', '#a39c9e', '#6b5f63'],
    trim: 0x5b3f86,
    accent: 0x44d3ff,
    weather: 'dust',
    ember: false,
  },
  {
    id: 'desert',
    name: 'DÉSERT DE FER',
    sky: 0xe0a05a,
    fog: 0xe0a05a,
    fogD: 0.0075,
    sun: 0xffd08a,
    sunI: 2.1,
    hemi: 0.95,
    ground: ['#b58a56', '#a67b4b', '#c39a64', '#8e6a43', '#a0744a'],
    road: '#6f5a44',
    walls: ['#8f6c4a', '#7a5b40', '#a8845c', '#6c5540'],
    trim: 0xb0512f,
    accent: 0xffb347,
    weather: 'dust',
    ember: false,
  },
  {
    id: 'neon',
    name: 'NÉON DISTRICT',
    sky: 0x0d0a24,
    fog: 0x0d0a24,
    fogD: 0.011,
    sun: 0x8a7dff,
    sunI: 1.15,
    hemi: 0.7,
    ground: ['#1b1a33', '#15142a', '#232146', '#121022', '#191933'],
    road: '#0d0c1c',
    walls: ['#2c2a52', '#3a3768', '#252347', '#403c6e'],
    trim: 0x22d3ee,
    accent: 0xff3ea5,
    weather: 'rain',
    ember: false,
  },
  {
    id: 'boreal',
    name: 'STATION BORÉALE',
    sky: 0x9fb6cf,
    fog: 0x9fb6cf,
    fogD: 0.0095,
    sun: 0xe6f0ff,
    sunI: 1.7,
    hemi: 1.0,
    ground: ['#c8d2de', '#b3bfce', '#dde5ee', '#9eabbb', '#b8c4d2'],
    road: '#7e8998',
    walls: ['#8d9aab', '#7a8799', '#a8b4c2', '#687788'],
    trim: 0x3f7fa8,
    accent: 0x7df9ff,
    weather: 'snow',
    ember: false,
  },
  {
    id: 'toxic',
    name: 'ZONE TOXIQUE',
    sky: 0x4a5c2e,
    fog: 0x4a5c2e,
    fogD: 0.013,
    sun: 0xc9e08a,
    sunI: 1.35,
    hemi: 0.85,
    ground: ['#3f4a30', '#33402a', '#4c5a38', '#2c3624', '#44502f'],
    road: '#3a3d33',
    walls: ['#5a6048', '#4a5039', '#6b7256', '#3f4634'],
    trim: 0x7d8a2e,
    accent: 0xa0ff3e,
    weather: 'spores',
    ember: false,
  },
])
