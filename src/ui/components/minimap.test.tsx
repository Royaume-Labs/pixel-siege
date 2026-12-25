// @vitest-environment jsdom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { expect, test } from 'vitest'

import { Minimap } from './minimap.tsx'

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

test('leaves no dot behind when enemies overlap and then move', () => {
  const host = document.createElement('div')
  const root = createRoot(host)
  const show = (points: { x: number; y: number }[]) =>
    act(() =>
      root.render(
        <Minimap
          heading={0}
          walls={[]}
          roads={[]}
          chests={[]}
          enemies={points.map((point) => ({ ...point, type: 'grunt' }))}
        />,
      ),
    )
  const dots = () =>
    [...host.querySelectorAll('.minimap__enemy')].map((dot) =>
      dot.getAttribute('x'),
    )

  show([
    { x: 10, y: 10 },
    { x: 10, y: 10 },
  ])
  show([
    { x: 20, y: 10 },
    { x: 20, y: 10 },
  ])
  show([{ x: 30, y: 10 }])

  expect(dots()).toEqual(['28'])
  act(() => root.unmount())
})
