import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { SignInGate } from './ui/screens/sign-in-gate.tsx'
import '@fontsource/barlow-condensed/600.css'
import '@fontsource/barlow-condensed/700.css'
import '@fontsource/barlow-condensed/800.css'
import '@fontsource/barlow-condensed/800-italic.css'
import '@fontsource/barlow-condensed/900-italic.css'
import '@fontsource/vt323/latin-400.css'
import './ui/styles/global.css'
import './ui/styles/ui.css'
import './ui/styles/choices.css'
import './ui/styles/pages.css'
import './ui/styles/station.css'
import './ui/styles/base-ui.css'
import './ui/styles/hud.css'
import './ui/styles/menu.css'
import './ui/styles/lobby.css'
import './ui/styles/run-screens.css'
import './ui/styles/wardrobe.css'
import './ui/styles/shop.css'
import './ui/styles/bestiary.css'
import './ui/styles/chat.css'
import './ui/styles/royaume.css'
import './ui/styles/hud-frames.css'
import './ui/styles/touch.css'
import './ui/styles/phone.css'

/** The game is most of the code: the sign-in screen does not wait for it. */
const App = lazy(async () => ({ default: (await import('./app.tsx')).App }))

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Suspense>
      <SignInGate>{(profile) => <App profile={profile} />}</SignInGate>
    </Suspense>
  </StrictMode>,
)
