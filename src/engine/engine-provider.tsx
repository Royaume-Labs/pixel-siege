import type { ReactElement } from "react"
import { EngineContext, type EnginePort } from "@/engine/port"

export interface EngineProviderProps {
  port: EnginePort
  children: ReactElement
}

/** The game plugs itself here: the interface calls the port, never Three.js nor the engine. */
export const EngineProvider = ({ port, children }: EngineProviderProps) => <EngineContext.Provider value={port}>{children}</EngineContext.Provider>
