import type { ReactElement } from "react"
import { AppShell } from "@/app/layout/app-shell"
import { InterfaceSettings } from "@/app/layout/interface-settings"
import { PlayerProvider } from "@/app/providers/player-provider"
import { ToastProvider } from "@/components/ui/toast-provider"
import { TooltipProvider } from "@/components/ui/tooltip"
import { DirectionProvider } from "@base-ui/react/direction-provider"
import { EngineProvider } from "@/engine/engine-provider"
import { threePort } from "@/engine/three/port"

/** The interface whole: the game's port, what it needs around, then the shell every screen lives in. */
export const App = ({ children }: { children?: ReactElement }) => (
  <EngineProvider port={threePort}>
    <DirectionProvider direction="ltr">
      <TooltipProvider>
        <ToastProvider>
          <PlayerProvider>
            <InterfaceSettings />
            <AppShell>{children}</AppShell>
          </PlayerProvider>
        </ToastProvider>
      </TooltipProvider>
    </DirectionProvider>
  </EngineProvider>
)
