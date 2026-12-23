import { Avatar } from '@base-ui/react/avatar'

/** @param {{ initials: string }} props */
export function BaseAvatar({ initials }) {
  return (
    <Avatar.Root className="bui-avatar ui-panel">
      <Avatar.Fallback>{initials}</Avatar.Fallback>
    </Avatar.Root>
  )
}
