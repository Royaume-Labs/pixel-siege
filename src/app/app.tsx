import type { ReactElement } from "react"
import { AppShell } from "@/app/layout/app-shell"
import { InterfaceSettings } from "@/app/layout/interface-settings"
import { PauseHost } from "@/app/layout/pause-host"
import { RunStage } from "@/app/layout/run/stage"
import { PauseProvider } from "@/app/providers/pause-provider"
import { PlayerProvider } from "@/app/providers/player-provider"
import { ToastProvider } from "@/components/ui/toast-provider"
import { TooltipProvider } from "@/components/ui/tooltip"
import { DirectionProvider } from "@base-ui/react/direction-provider"
import { ServerProvider } from "@/engine/server/provider"
import { GameProvider } from "@/engine/game/provider"

/** The interface whole: the server read once, the game's port, what it needs around, then the shell every screen lives in, and the run and its pause over it. */
export const App = ({ children }: { children?: ReactElement }) => (
  <ServerProvider>
    <GameProvider>
      <DirectionProvider direction="ltr">
        <TooltipProvider>
          <ToastProvider>
            <PlayerProvider>
              <PauseProvider>
                <InterfaceSettings />
                <RunStage />
                <AppShell>{children}</AppShell>
                <PauseHost />
              </PauseProvider>
            </PlayerProvider>
          </ToastProvider>
        </TooltipProvider>
      </DirectionProvider>
    </GameProvider>
  </ServerProvider>
)
