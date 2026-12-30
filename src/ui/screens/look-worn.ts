/*
 * The look worn among those a page lists. The account says a skin by its id;
 * when that id is none of the looks listed, the look of the base is what the
 * weapon fights with, and the page says so: one line alone is marked, never
 * two, never none.
 */

/**
 * The id of the look worn: the one the account says when it is among `looks`,
 * else `base`.
 */
export const wornOf = <T extends { id: string }>(looks: readonly T[], said: string | null | undefined, base: string): string =>
  looks.some((look) => look.id === said) ? (said as string) : base
