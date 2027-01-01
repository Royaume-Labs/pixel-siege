/** Where a point of the world stands on the mini-carte, the way the player looks always up: east and south in metres become shares of the half-width. */
export const projectToMap = (x: number, z: number, heading: number, range: number) => {
  const rad = (heading * Math.PI) / 180
  return { x: (x * Math.cos(rad) + z * Math.sin(rad)) / range, y: (-x * Math.sin(rad) + z * Math.cos(rad)) / range }
}
