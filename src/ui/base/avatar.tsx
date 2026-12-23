import { Avatar } from '@base-ui/react/avatar'

/** @param {{ initials: string }} props */
export function BaseAvatar({ initials }: { initials: string }) {
  return (
    <Avatar.Root className="bui-avatar ui-panel">
      <Avatar.Fallback>{initials}</Avatar.Fallback>
    </Avatar.Root>
  )
}
