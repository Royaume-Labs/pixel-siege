import { classNames } from "@/ui/components/class-names"
import { RoyIcon } from "@/ui/components/roy-icon"
import { formatNumber, toPercent } from "@/ui/screens/hud-format"
import { PRESTIGE_READY } from "@/ui/components/vitals"
import type { Standing } from "@/game/data/progression"

/** The level of the player on the card of the navigation, with the XP of the level as a thin bar; the last level says the prestige is ready. */
const TopNavLevel = ({ standing }: { standing: Standing }) => (
  <p className="flex items-center gap-6 text-[length:calc(var(--ui-unit)*11)] text-text-dim">
    <span className="hud-figure">Niveau {formatNumber(standing.level)}</span>
    {standing.ready ? (
      <span className="tracking-wider text-accent">{PRESTIGE_READY}</span>
    ) : (
      <span
        className="border-white/18 bg-black/60 block h-[calc(var(--ui-unit)*3)] w-72 border"
        role="progressbar"
        aria-label={`Expérience du niveau ${formatNumber(standing.level)}`}
        aria-valuemin={0}
        aria-valuemax={standing.needed}
        aria-valuenow={Math.min(standing.into, standing.needed)}
      >
        <span className="block h-full bg-accent" style={{ width: `${toPercent(standing.into, standing.needed)}%` }} />
      </span>
    )}
  </p>
)

export interface Profile {
  name: string
  avatarUrl: string
  /** ROY balance, `null` when unknown. */
  roy: number | null
  /** Where the player stands, as the server says it; absent for a player not signed in. */
  standing?: Standing
}

export interface NavItem {
  label: string
  onSelect: () => void
  active?: boolean
  /** A light sweeps the entry now and then: there is something to see there. */
  shine?: boolean
}

export interface TopNavProps {
  /** Absent without a Discord session. */
  profile?: Profile
  /** The sections of the main menu; none in a run or in a lobby. */
  items?: readonly NavItem[]
  /** Releases the player has not read: said on the way to the updates. */
  unreadUpdates?: number
  /** Makes the brand a way back to the home screen. */
  onHome?: () => void
  onSettings: () => void
  /** Opens the page of the updates; the button is there only when given. */
  onUpdates?: () => void
  /** Whether the theme of the menus is cut, and what cuts or restores it. */
  menuMuted?: boolean
  onMenuMusic?: () => void
}

/** A line drawing of a speaker; `waves` are heard, `cross` says it is cut. */
const SPEAKER = "M11 5 6 9H2v6h4l5 4z"
const WAVES = "M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"
const CROSS = "M17 9l6 6M23 9l-6 6"
/** A sheet of news, its lines written. */
const UPDATES = "M5 4h14v16H5zM8 8h8M8 12h8M8 16h5"
/** A gear of eight teeth. */
const GEAR =
  "M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"

/** The logo of the game, as the owner drew it: decorative inside a button that says where it goes. */
export function BrandLogo({ named }: { named: boolean }) {
  return <img className="top-nav__logo" src="/assets/ui/brand/logo.png" alt={named ? "Pixel Siege 3D" : ""} width={640} height={320} />
}

/** The name of the game, its kingdom under siege; a way home when `onHome` is given. */
const Brand = ({ onHome }: {
  onHome?: () => void
}) => {
  const content = <BrandLogo named={!onHome} />
  return onHome ? (
    <button type="button" className="top-nav__brand" aria-label="Accueil" onClick={onHome}>
      {content}
    </button>
  ) : (
    <span className="top-nav__brand">{content}</span>
  )
}

/**
 * Bar of the top of every menu: the sections of the game, the updates, the
 * music, the settings, and who is playing.
 */
export function TopNav({ profile, items = [], unreadUpdates = 0, onHome, onSettings, onUpdates, menuMuted, onMenuMusic }: TopNavProps) {
  return (
    <header className="top-nav">
      <Brand onHome={onHome} />
      {items.length > 0 && (
        <nav className="top-nav__links" aria-label="Navigation principale">
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              className={classNames("top-nav__link", item.shine && "top-nav__link--shine")}
              aria-current={item.active ? "page" : undefined}
              onClick={item.onSelect}
            >
              {item.label}
            </button>
          ))}
        </nav>
      )}
      <div className="top-nav__actions">
        {onUpdates && (
          <button
            type="button"
            className={classNames("top-nav__action top-nav__action--updates", unreadUpdates > 0 && "top-nav__action--blinking")}
            aria-label={unreadUpdates > 0 ? `Mises à jour, ${unreadUpdates} non lue${unreadUpdates > 1 ? "s" : ""}` : "Mises à jour"}
            onClick={onUpdates}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d={UPDATES} />
            </svg>
            <span>Mises à jour</span>
            {unreadUpdates > 0 && <b className="top-nav__count">[{unreadUpdates}]</b>}
          </button>
        )}
        {onMenuMusic && (
          <button
            type="button"
            className="top-nav__action"
            aria-label={menuMuted ? "Remettre la musique des menus" : "Couper la musique des menus"}
            aria-pressed={menuMuted}
            onClick={onMenuMusic}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d={SPEAKER} />
              <path d={menuMuted ? CROSS : WAVES} />
            </svg>
          </button>
        )}
        <button type="button" className="top-nav__action" aria-label="Paramètres" onClick={onSettings}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={GEAR} />
          </svg>
        </button>
        {profile && (
          <div className="top-nav__profile">
            <img className="top-nav__avatar" src={profile.avatarUrl} alt="" />
            <div>
              <p className="top-nav__name">{profile.name}</p>
              {profile.roy !== null && (
                <p className="top-nav__roy">
                  <RoyIcon />
                  {new Intl.NumberFormat("fr-FR").format(profile.roy)} ROY
                </p>
              )}
              {profile.standing && <TopNavLevel standing={profile.standing} />}
            </div>
          </div>
        )}
      </div>
    </header>
  )
}
