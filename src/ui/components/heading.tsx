import { classNames } from './class-names.ts'

/**
 * Screen or dialog title with an optional subtitle. Wrap part of `title` in
 * `<span className="ui-title__accent">` for the two-colour logo look.
 *
 * @param {{
 *   title: React.ReactNode,
 *   subtitle?: React.ReactNode,
 *   level?: 1 | 2 | 3,
 *   tone?: 'default' | 'victory' | 'defeat',
 *   titleId?: string,
 *   subtitleId?: string,
 * }} props
 */
export function Heading({
  title,
  subtitle,
  level = 2,
  tone = 'default',
  titleId,
  subtitleId,
}: {
    title: React.ReactNode
    subtitle?: React.ReactNode
    level?: 1 | 2 | 3
    tone?: 'default' | 'victory' | 'defeat'
    titleId?: string
    subtitleId?: string
  }) {
  const Title = `h${level}`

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
