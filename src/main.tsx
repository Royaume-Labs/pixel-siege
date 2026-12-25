import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './app.tsx'
import '@fontsource/vt323/latin-400.css'
import './ui/styles/global.css'
import './ui/styles/ui.css'
import './ui/styles/base-ui.css'
import './ui/styles/hud.css'
import './ui/styles/menu.css'
import './ui/styles/chat.css'
import './ui/styles/touch.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
