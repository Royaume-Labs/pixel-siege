import { ArrowLeft, ArrowRight, Backpack, Bell, ChartColumn, Check, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Clock, Coins, Crosshair, Crown, Ellipsis, Eye, Funnel, Gamepad2, Hand, HardHat, House, Info, LayoutGrid, Lock, Minus, Monitor, Newspaper, Package, Pause, PersonStanding, Play, Plus, RotateCcw, ScanFace, Search, Settings, Shield, Shirt, ShoppingBag, Skull, SportShoe, Star, Sticker, Sword, Target, TriangleAlert, Trophy, User, Users, Volume2, Bomb, BriefcaseMedical, Compass, Heart, Hourglass, Map, Medal, RadioTower, Wind, X, Zap } from "@lucide-pixel/react"
import { cn } from "@/lib/cn"

/** The icon of the interface by the name the catalogues know it as. No Lucide icon draws a gun: the crosshair stands for the rifle. */
const ICONS = {
  home: House,
  shirt: Shirt,
  rifle: Crosshair,
  bag: ShoppingBag,
  skull: Skull,
  chart: ChartColumn,
  news: Newspaper,
  gear: Settings,
  "chevron-right": ChevronRight,
  "chevron-down": ChevronDown,
  "chevron-left": ChevronLeft,
  "chevron-up": ChevronUp,
  close: X,
  check: Check,
  lock: Lock,
  plus: Plus,
  minus: Minus,
  bell: Bell,
  search: Search,
  filter: Funnel,
  dots: Ellipsis,
  "arrow-right": ArrowRight,
  "arrow-left": ArrowLeft,
  users: Users,
  user: User,
  crown: Crown,
  clock: Clock,
  trophy: Trophy,
  star: Star,
  info: Info,
  warning: TriangleAlert,
  target: Target,
  play: Play,
  pause: Pause,
  shield: Shield,
  bolt: Zap,
  sword: Sword,
  coin: Coins,
  crate: Package,
  helmet: HardHat,
  face: ScanFace,
  pants: PersonStanding,
  gloves: Hand,
  boots: SportShoe,
  backpack: Backpack,
  patch: Sticker,
  display: Monitor,
  sound: Volume2,
  gamepad: Gamepad2,
  layout: LayoutGrid,
  eye: Eye,
  rotate: RotateCcw,
  bomb: Bomb,
  medkit: BriefcaseMedical,
  heart: Heart,
  compass: Compass,
  map: Map,
  crosshair: Crosshair,
  beacon: RadioTower,
  wind: Wind,
  hourglass: Hourglass,
  medal: Medal,
} as const

export type IconName = keyof typeof ICONS

export const ICON_NAMES = Object.keys(ICONS) as IconName[]

export interface PixelIconProps {
  name: IconName
  className?: string
  title?: string
}

/** An icon of the interface: a Lucide Pixel icon, squares on a 24 x 24 grid, shown at the 16 units the interface gives an icon. */
export const PixelIcon = ({ name, className, title }: PixelIconProps) => {
  const Icon = ICONS[name]
  return (
    <Icon role={title ? "img" : undefined} className={cn("size-[calc(16*var(--ui-unit))] shrink-0", className)}>
      {title ? <title>{title}</title> : undefined}
    </Icon>
  )
}
