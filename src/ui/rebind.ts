import type { BindableAction, Bindings } from '../shared/constants/controls.ts'

/** `code` moves to the slot of `action` and leaves every other action. */
export function rebind(
  bindings: Bindings,
  action: BindableAction,
  slot: number,
  code: string | null,
): Bindings {
  const next = Object.fromEntries(
    Object.entries(bindings).map(([name, codes]) => [
      name,
      codes.filter((other) => other !== code),
    ]),
  ) as Record<BindableAction, string[]>
  const codes = [...bindings[action]]
  if (code === null) codes.splice(slot, 1)
  else codes[slot] = code
  next[action] = [...new Set(codes.filter(Boolean))]
  return next
}
