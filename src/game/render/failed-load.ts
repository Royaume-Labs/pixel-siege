/*
 * A model that never came. Nothing stops for it: the view goes on without
 * the model, as a box or with nothing, and keeps why it has none.
 */

/** What a view holds of the models it could not load. */
export interface LoadFailures {
  /** The first model of the view that failed to load; `null` while all came. */
  loadError: unknown
}

/** Says that a model of the view failed to load: kept as its first failure, for whoever can act on it, and said here for the developer. */
export const loadFailed = (view: LoadFailures, what: string, error: unknown): void => {
  view.loadError ??= error
  console.warn(`Cannot load ${what}`, error)
}
