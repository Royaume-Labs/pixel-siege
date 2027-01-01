import type { ScreenComponentProps } from "@/app/router/screen-registry"
import { back } from "@/app/router/navigation"
import { Screen } from "@/components/layout/screen"
import { SettingsPage } from "@/features/settings/page"

/** The settings as a screen of the menus; the same page stands in the pause, over the game. */
export const SettingsScreen = (_props: ScreenComponentProps) => (
  <Screen label="Paramètres" padding="none" className="px-32 pt-24 pb-16">
    <SettingsPage onBack={back} />
  </Screen>
)
