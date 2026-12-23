import { Avatar } from '@base-ui/react/avatar'

export interface BaseAvatarProps {
  initials: string
}

export function BaseAvatar({ initials }: BaseAvatarProps) {
  return (
    <Avatar.Root className="bui-avatar ui-panel">
      <Avatar.Fallback>{initials}</Avatar.Fallback>
    </Avatar.Root>
  )
}
