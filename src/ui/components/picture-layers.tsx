/*
 * A picture in layers: files one over the other, each the soldier wearing
 * one piece. Small files, loaded as they come into view. A layer missing on
 * the folder shows what stands in for it, never a broken image.
 */
import { useState } from "react"
import { classNames } from "@/ui/components/class-names"
import { PICTURE_SIZE, type PictureLayer } from "@/game/data/wardrobe-pictures"

export interface PictureLayersProps {
  layers: readonly PictureLayer[]
  className?: string
}

function Layer({ layer }: { layer: PictureLayer }) {
  const [src, setSrc] = useState(layer.src)
  const [failed, setFailed] = useState(false)

  if (failed) return null

  return (
    <img
      src={src}
      alt=""
      width={PICTURE_SIZE}
      height={PICTURE_SIZE}
      loading="lazy"
      decoding="async"
      onError={() => {
        if (layer.fallback && src !== layer.fallback) setSrc(layer.fallback)
        else setFailed(true)
      }}
    />
  )
}

export function PictureLayers({ layers, className }: PictureLayersProps) {
  return (
    <span className={classNames("ui-layers", className)}>
      {layers.map((layer) => (
        <Layer key={layer.src} layer={layer} />
      ))}
    </span>
  )
}
