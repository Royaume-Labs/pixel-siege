import type { ScreenComponentProps } from "@/app/router/screen-registry"
import { Screen } from "@/components/layout/screen"
import { LoadoutPage } from "@/features/loadout/page"

/** The casier as a screen of the menus; the same page stands in the pause, over the game. */
export const LoadoutScreen = (_props: ScreenComponentProps) => (
  <Screen label="Casier" padding="none" className="px-32 pt-24 pb-16">
    <LoadoutPage />
  </Screen>
)
