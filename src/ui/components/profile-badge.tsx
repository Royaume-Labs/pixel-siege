import { RoyIcon } from '@/ui/components/roy-icon'

export interface Profile {
  name: string
  avatarUrl: string
  /** ROY balance, `null` when unknown. */
  roy: number | null
}

export interface ProfileBadgeProps {
  /** Absent without a Discord session. */
  profile?: Profile
  onSettings: () => void
  /** Whether the theme of the menus is cut, and what cuts or restores it. */
  menuMuted?: boolean
  onMenuMusic?: () => void
}

/** A speaker in pixels; `waves` are its three bars of sound, a cross when it is cut. */
const SPEAKER = 'M1 4h2v4H1zM3 3h1v6H3zM4 2h1v8H4zM5 1h1v10H5z'
const WAVES = 'M7 4h1v4H7zM9 3h1v6H9zM11 2h1v8h-1z'
const CROSS = 'M7 3h2v2H7zM10 3h2v2h-2zM8 5h2v2H8zM7 7h2v2H7zM10 7h2v2h-2z'

/**
 * Top right corner of every menu: who is playing, the music of the menus
 * and the settings.
 */
export function ProfileBadge({ profile, onSettings, menuMuted, onMenuMusic }: ProfileBadgeProps) {
  return (
    <aside className="profile-badge" aria-label="Profil">
      {profile && (
        <div className="profile-badge__card ui-panel">
          <img className="profile-badge__avatar" src={profile.avatarUrl} alt="" />
          <div>
            <p className="profile-badge__name">{profile.name}</p>
            {profile.roy !== null && (
              <p className="profile-badge__roy">
                <RoyIcon />
                {new Intl.NumberFormat('fr-FR').format(profile.roy)} ROY
              </p>
            )}
          </div>
        </div>
      )}
      {onMenuMusic && (
        <button
          type="button"
          className="profile-badge__settings ui-panel"
          aria-label={menuMuted ? 'Remettre la musique des menus' : 'Couper la musique des menus'}
          aria-pressed={menuMuted}
          onClick={onMenuMusic}
        >
          <svg viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden="true">
            <path fill="currentColor" fillRule="evenodd" d={SPEAKER} />
            <path fill="currentColor" fillRule="evenodd" d={menuMuted ? CROSS : WAVES} />
          </svg>
        </button>
      )}
      <button type="button" className="profile-badge__settings ui-panel" aria-label="Paramètres" onClick={onSettings}>
        <svg viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden="true">
          <path
            fill="currentColor"
            fillRule="evenodd"
            d="M5 0h2v2h1V1h2v1h1v2h-1v1h2v2h-2v1h1v2h-1v1H8v-1H7v2H5v-2H4v1H2v-1H1V8h1V7H0V5h2V4H1V2h1V1h2v1h1zM4 4v4h4V4z"
          />
        </svg>
      </button>
    </aside>
  )
}
