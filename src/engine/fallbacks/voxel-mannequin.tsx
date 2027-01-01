import { VoxelCube } from "@/engine/fallbacks/voxel-cube"
import { DARK, SIEGE, STEEL, VOID } from "@/engine/fallbacks/voxel-tones"

/** A stand-in for the soldier: the proportions of a voxel operator in the greys of PIXEL, one shoulder of SIEGE. */
export const VoxelMannequin = () => (
  <div className="absolute inset-0 animate-turntable motion-reduce:hidden" style={{ transformStyle: "preserve-3d", transformOrigin: "0 0" }}>
    <VoxelCube x={0} y={5.5} z={0} w={1} h={1} d={1} tone={STEEL} />
    <VoxelCube x={0} y={5.4} z={0.5} w={0.6} h={0.24} d={0.08} tone={VOID} />
    <VoxelCube x={0} y={4} z={0} w={2} h={2} d={1} tone={STEEL} />
    <VoxelCube x={0} y={3.9} z={0.5} w={1.2} h={0.3} d={0.08} tone={DARK} />
    <VoxelCube x={0} y={2.5} z={0} w={2} h={1} d={1} tone={DARK} />
    <VoxelCube x={-1.5} y={4} z={0} w={1} h={2} d={1} tone={STEEL} />
    <VoxelCube x={1.5} y={4} z={0} w={1} h={2} d={1} tone={STEEL} />
    <VoxelCube x={1.5} y={5.25} z={0} w={1} h={0.5} d={1} tone={SIEGE} />
    <VoxelCube x={-0.5} y={1} z={0} w={1} h={2} d={1} tone={STEEL} />
    <VoxelCube x={0.5} y={1} z={0} w={1} h={2} d={1} tone={STEEL} />
    <VoxelCube x={-0.5} y={0.25} z={0.1} w={1} h={0.5} d={1.2} tone={DARK} />
    <VoxelCube x={0.5} y={0.25} z={0.1} w={1} h={0.5} d={1.2} tone={DARK} />
  </div>
)
