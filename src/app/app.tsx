import type { ReactElement } from "react"
import { AppShell } from "@/app/layout/app-shell"
import { InterfaceSettings } from "@/app/layout/interface-settings"
import { RunStage } from "@/app/layout/run/stage"
import { PlayerProvider } from "@/app/providers/player-provider"
import { ToastProvider } from "@/components/ui/toast-provider"
import { TooltipProvider } from "@/components/ui/tooltip"
import { DirectionProvider } from "@base-ui/react/direction-provider"
import { ServerProvider } from "@/engine/server/provider"
import { GameProvider } from "@/engine/game/provider"

/** The interface whole: the server read once, the game's port, what it needs around, then the shell every screen lives in, and the run over it. */
export const App = ({ children }: { children?: ReactElement }) => (
  <ServerProvider>
    <GameProvider>
      <DirectionProvider direction="ltr">
        <TooltipProvider>
          <ToastProvider>
            <PlayerProvider>
              <InterfaceSettings />
              <RunStage />
              <AppShell>{children}</AppShell>
            </PlayerProvider>
          </ToastProvider>
        </TooltipProvider>
      </DirectionProvider>
    </GameProvider>
  </ServerProvider>
)
