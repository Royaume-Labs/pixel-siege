import { classNames } from './class-names.ts'

export interface HeadingProps {
  title: React.ReactNode
  subtitle?: React.ReactNode
  level?: 1 | 2 | 3
  tone?: 'default' | 'victory' | 'defeat'
  titleId?: string
  subtitleId?: string
}

/**
 * Screen or dialog title with an optional subtitle. Wrap part of `title` in
 * `<span className="ui-title__accent">` for the two-colour logo look.
 */
export function Heading({
  title,
  subtitle,
  level = 2,
  tone = 'default',
  titleId,
  subtitleId,
}: HeadingProps) {
  const Title = `h${level}` as const

  return (
    <header className="ui-heading">
      <Title
        id={titleId}
        className={classNames(
          'ui-heading__title',
          'ui-title',
          tone !== 'default' && `ui-title--${tone}`,
        )}
      >
        {title}
      </Title>
      {subtitle && (
        <p id={subtitleId} className="ui-heading__subtitle">
          {subtitle}
        </p>
      )}
    </header>
  )
}
