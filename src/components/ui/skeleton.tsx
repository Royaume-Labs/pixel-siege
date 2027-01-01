import { cn } from "@/lib/cn"

export interface SkeletonProps {
  className?: string
}

export const Skeleton = ({ className }: SkeletonProps) => <div aria-hidden className={cn("animate-pulse-soft bg-bg-overlay", className)} />
