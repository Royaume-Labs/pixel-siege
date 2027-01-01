import type { ScreenComponentProps } from "@/app/router/screen-registry"
import { back } from "@/app/router/navigation"
import { Screen } from "@/components/layout/screen"
import { UpdatesPage } from "@/features/updates/page"

/** The notes of versions as a screen of the menus; the same page stands in the pause, over the game. */
export const UpdatesScreen = (_props: ScreenComponentProps) => (
  <Screen label="Mises à jour" padding="none" className="px-32 pt-24 pb-16">
    <UpdatesPage onBack={back} />
  </Screen>
)
