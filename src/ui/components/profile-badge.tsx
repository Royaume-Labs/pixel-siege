import { RoyIcon } from './roy-icon.tsx'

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
}

/** Top right corner of every menu: who is playing, and the settings. */
export function ProfileBadge({ profile, onSettings }: ProfileBadgeProps) {
  return (
    <aside className="profile-badge" aria-label="Profil">
      {profile && (
        <div className="profile-badge__card ui-panel">
          <img
            className="profile-badge__avatar"
            src={profile.avatarUrl}
            alt=""
          />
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
      <button
        type="button"
        className="profile-badge__settings ui-panel"
        aria-label="Paramètres"
        onClick={onSettings}
      >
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
