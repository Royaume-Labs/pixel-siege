// Legacy seed words of the menu's random button.
const WORDS = [
  'ROYAUME',
  'SIEGE',
  'NEON',
  'BOREAL',
  'TOXIQUE',
  'METEORE',
  'RUINE',
  'FEU',
  'ACME',
  'ZGEK',
]

/**
 * A readable random world seed such as `NEON-482`.
 *
 * @param {() => number} [random] Returns a number in [0, 1).
 */
export function randomSeed(random: () => number = Math.random) {
  const word = WORDS[Math.floor(random() * WORDS.length)]
  return `${word}-${Math.floor(100 + random() * 900)}`
}
