import { lazy, StrictMode, Suspense } from "react"
import { createRoot } from "react-dom/client"
import { SignInGate } from "@/ui/screens/sign-in-gate"
import "@fontsource/bebas-neue/400.css"
import "@fontsource/saira-semi-condensed/400.css"
import "@fontsource/saira-semi-condensed/600.css"
import "@fontsource/saira-semi-condensed/700.css"
import "@fontsource/share-tech-mono/400.css"
import "@/ui/styles/tailwind.css"
import "@/ui/styles/global.css"
import "@/ui/styles/ui.css"
import "@/ui/styles/choices.css"
import "@/ui/styles/pages.css"
import "@/ui/styles/station.css"
import "@/ui/styles/base-ui.css"
import "@/ui/styles/hud.css"
import "@/ui/styles/hud-panels.css"
import "@/ui/styles/hud-map.css"
import "@/ui/styles/menu.css"
import "@/ui/styles/lobby.css"
import "@/ui/styles/run-screens.css"
import "@/ui/styles/wardrobe.css"
import "@/ui/styles/shop.css"
import "@/ui/styles/attachments.css"
import "@/ui/styles/outfits.css"
import "@/ui/styles/dressing-room.css"
import "@/ui/styles/bestiary.css"
import "@/ui/styles/chat.css"
import "@/ui/styles/touch.css"
import "@/ui/styles/phone.css"

/** The game is most of the code: the sign-in screen does not wait for it. */
const App = lazy(async () => ({ default: (await import("@/app")).App }))

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Suspense>
      <SignInGate>{(profile) => <App profile={profile} />}</SignInGate>
    </Suspense>
  </StrictMode>,
)
