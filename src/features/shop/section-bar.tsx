import { navigate } from "@/app/router/navigation"
import { ScreenHeading } from "@/components/layout/screen-heading"

export interface SectionBarProps {
  title: string
  subtitle: string
  className?: string
}

/** The head of a shop: the way back to the ways in, and what the shop sells. The ROY are those of the bar above. */
export const SectionBar = ({ title, subtitle, className }: SectionBarProps) => (
  <ScreenHeading onBack={() => navigate("shop")} backLabel="Retour à la boutique" label="Boutique" title={title} subtitle={subtitle} className={className} />
)
