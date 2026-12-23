// Dev-only entry, served by `screens.html`, outside the production build.
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/vt323/latin-400.css'
import '../styles/global.css'
import '../styles/ui.css'
import '../styles/base-ui.css'
import '../styles/hud.css'
import '../styles/menu.css'
import { ScreensGallery } from './screens-gallery.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ScreensGallery />
  </StrictMode>,
)
