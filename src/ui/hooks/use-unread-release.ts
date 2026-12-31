import { useCallback, useMemo, useState } from "react"
import changelogMarkdown from "@/../CHANGELOG.md?raw"
import { latestRelease, type Release } from "@/shared/changelog"
import { keep, kept } from "@/ui/hooks/browser-store"

export const RELEASE_READ = "pixel-siege:release-read"
export const RELEASE_LATER = "pixel-siege:release-later"

/**
 * The latest release of the game while the player has not read it, and
 * whether to say it on the home. A player who has never come across a
 * release has nothing unread; "Plus tard" keeps the home quiet until the
 * next visit, not the way to the notes.
 */
export const useUnreadRelease = (markdown: string = changelogMarkdown) => {
  const latest = useMemo(() => latestRelease(markdown), [markdown])
  const [read, setRead] = useState(() => kept(window.localStorage, RELEASE_READ) ?? latest?.version)
  const [later, setLater] = useState(() => kept(window.sessionStorage, RELEASE_LATER))

  const markRead = useCallback(() => {
    if (!latest) return

    keep(window.localStorage, RELEASE_READ, latest.version)
    setRead(latest.version)
  }, [latest])

  const markLater = useCallback(() => {
    if (!latest) return

    keep(window.sessionStorage, RELEASE_LATER, latest.version)
    setLater(latest.version)
  }, [latest])

  /** The latest release while the player has not read it: its way stays lit. */
  const release: Release | null = latest && latest.version !== read ? latest : null

  return {
    release,
    /** Whether to say it on the home: until read, or put off until the next visit. */
    prompt: release !== null && release.version !== later,
    markRead,
    markLater,
  }
}
