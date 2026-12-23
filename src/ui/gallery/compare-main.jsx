// Dev-only entry, served by `compare.html`, outside the production build.
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/vt323/latin-400.css'
import '../styles/global.css'
import '../styles/ui.css'
import '../styles/base-ui.css'
import './gallery.css'
import './compare.css'
import { Compare } from './compare.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Compare />
  </StrictMode>,
)
