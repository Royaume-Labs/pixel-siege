// Dev-only entry, served by `screens.html`, outside the production build.
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/barlow-condensed/600.css'
import '@fontsource/barlow-condensed/700.css'
import '@fontsource/barlow-condensed/800.css'
import '@fontsource/barlow-condensed/800-italic.css'
import '@fontsource/barlow-condensed/900-italic.css'
import '@fontsource/vt323/latin-400.css'
import '../styles/global.css'
import '../styles/ui.css'
import '../styles/base-ui.css'
import '../styles/hud.css'
import '../styles/menu.css'
import '../styles/royaume.css'
import '../styles/hud-frames.css'
import { ScreensGallery } from './screens-gallery.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ScreensGallery />
  </StrictMode>,
)
