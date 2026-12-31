import { useEscape } from "@/ui/hooks/use-escape"
import { classNames } from "@/ui/components/class-names"
import { Heading } from "@/ui/components/heading"
import { Screen, type ScreenVeil } from "@/ui/components/screen"

export interface PageScreenProps {
  title: string
  subtitle: string
  veil?: ScreenVeil
  wide?: boolean
  /** Takes the whole width of the screen. */
  full?: boolean
  /** Takes the whole height left under the title too: what it holds scrolls inside. */
  fill?: boolean
  onBack: () => void
  children: React.ReactNode
}

/**
 * A titled page reached from a menu: its content, the top navigation bar
 * being its way back. Escape goes back too.
 */
export const PageScreen = ({ title, subtitle, veil, wide, full, fill, onBack, children }: PageScreenProps) => {
  useEscape(onBack)

  return (
    <Screen label={title} veil={veil} hints={[{ keys: "Échap", label: "Retour" }]}>
      <div className={classNames("ui-page", wide && "ui-page--wide", full && "ui-page--full", fill && "ui-page--fill")}>
        <Heading level={1} title={title} subtitle={subtitle} />
        {children}
      </div>
    </Screen>
  )
}
