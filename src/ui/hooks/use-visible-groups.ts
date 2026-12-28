import { useEffect, useState, type RefObject } from 'react'

/**
 * The groups of a list that are on screen or near it, by their `data-group`:
 * a long list is pictured only where the player looks.
 */
export function useVisibleGroups(container: RefObject<HTMLElement | null>, count: number) {
  const [visible, setVisible] = useState<ReadonlySet<string>>(new Set())

  useEffect(() => {
    const root = container.current

    if (!root || typeof IntersectionObserver === 'undefined') return undefined

    const shown = new Set<string>()
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          const group = target.getAttribute('data-group')!

          if (isIntersecting) shown.add(group)
          else shown.delete(group)
        }

        setVisible(new Set(shown))
      },
      { root, rootMargin: '240px 0px' },
    )

    for (const group of root.querySelectorAll('[data-group]')) observer.observe(group)

    return () => observer.disconnect()
  }, [container, count])

  return visible
}
