import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "@fontsource/bebas-neue/400.css"
import "@fontsource/saira-semi-condensed/400.css"
import "@fontsource/saira-semi-condensed/600.css"
import "@fontsource/saira-semi-condensed/700.css"
import "@fontsource/share-tech-mono/400.css"
import "@fontsource/silkscreen/400.css"
import "@fontsource/silkscreen/700.css"
import "@fontsource/jersey-10/400.css"
import "@/styles/tailwind.css"
import "@/styles/base.css"
import { App } from "@/app/app"

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
