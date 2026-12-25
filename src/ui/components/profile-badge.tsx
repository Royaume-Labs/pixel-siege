import { RoyIcon } from './roy-icon.tsx'

export interface ProfileBadgeProps {
  name: string
  avatarUrl: string
  /** ROY balance, `null` when unknown. */
  roy: number | null
}

/** Who is playing, in the top right corner of the menu. */
export function ProfileBadge({ name, avatarUrl, roy }: ProfileBadgeProps) {
  return (
    <aside className="profile-badge ui-panel" aria-label="Profil">
      <img className="profile-badge__avatar" src={avatarUrl} alt="" />
      <div>
        <p className="profile-badge__name">{name}</p>
        {roy !== null && (
          <p className="profile-badge__roy">
            <RoyIcon />
            {new Intl.NumberFormat('fr-FR').format(roy)} ROY
          </p>
        )}
      </div>
    </aside>
  )
}
