import { createStore } from "@/lib/store"
import { isScreenId, type ScreenId } from "@/app/router/screens"

export interface Location {
  screen: ScreenId
  params: readonly string[]
}

export interface NavigationState extends Location {
  history: readonly string[]
}

/** The screen and what it needs, read from the path of the address: `/shop/armes`. Anything unknown is the home. */
export const parsePath = (path: string): Location => {
  const [raw = "home", ...params] = path.replace(/^\/+/, "").split("/")
  return {
    screen: isScreenId(raw) ? raw : "home",
    params: params.filter(Boolean).map(decodeURIComponent),
  }
}

/** The path of a screen, in English like the code: `/shop/armes`. The home is the root of the site. */
export const pathOf = (screen: ScreenId, params: readonly string[] = []) =>
  screen === "home" && params.length === 0 ? "/" : `/${[screen, ...params.map(encodeURIComponent)].join("/")}`

const read = (): NavigationState => ({
  ...parsePath(window.location.pathname),
  history: [],
})

const store = createStore<NavigationState>(read())

/** The browser moved along its history: back when the address is where one came from, forward otherwise. */
export const setFromBrowser = () =>
  store.set((state) => {
    const next = parsePath(window.location.pathname)
    const path = pathOf(next.screen, next.params)
    if (state.history.at(-1) === path) return {
      ...next,
      history: state.history.slice(0, -1),
    }
    const from = pathOf(state.screen, state.params)
    return {
      ...next,
      history: from === path ? state.history : [...state.history, from],
    }
  })

/** Goes to a screen, with what it needs in its address. `replace` changes the address without a step in history. */
export const navigate = (screen: ScreenId, params: readonly string[] = [], { replace = false }: { replace?: boolean } = {}) => {
  const path = pathOf(screen, params)
  const same = window.location.pathname === path
  if (!same) {
    if (replace) window.history.replaceState(null, "", path)
    else window.history.pushState(null, "", path)
  }
  store.set((state) => ({
    screen,
    params,
    history: replace || same || state.screen === screen ? state.history : [...state.history, pathOf(state.screen, state.params)],
  }))
}

/** One step back: the screen one came from, or the home when there is none. */
export const back = () => {
  if (store.get().history.length > 0) window.history.back()
  else navigate("home", [], { replace: true })
}

export const useNavigation = () => store.use()
