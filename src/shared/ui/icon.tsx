import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Copy,
  Eye,
  EyeOff,
  Globe,
  GripVertical,
  Laptop,
  LogOut,
  type LucideIcon,
  Monitor,
  Moon,
  MoreHorizontal,
  Plus,
  Settings,
  Sun,
  Trash2,
  User,
} from 'lucide-react'
import type { ComponentProps, ReactNode } from 'react'

type IconProps = Omit<ComponentProps<'svg'>, 'ref'> & { size?: 16 | 24 }

const DEFAULT_SIZE = 16
const STROKE_WIDTH = 2

function createIcon(LucideComponent: LucideIcon) {
  return function RenderIcon({ size = DEFAULT_SIZE, ...props }: IconProps): ReactNode {
    return (
      <LucideComponent
        width={size}
        height={size}
        strokeWidth={STROKE_WIDTH}
        aria-hidden="true"
        {...props}
      />
    )
  }
}

export const IconCheck = createIcon(Check)
export const IconAlert = createIcon(AlertTriangle)
export const IconDevice = createIcon(Laptop)
export const IconChevronDown = createIcon(ChevronDown)
export const IconChevronLeft = createIcon(ChevronLeft)
export const IconChevronRight = createIcon(ChevronRight)
export const IconChevronsLeft = createIcon(ChevronsLeft)
export const IconChevronsRight = createIcon(ChevronsRight)
export const IconPlus = createIcon(Plus)
export const IconGrip = createIcon(GripVertical)
export const IconKebab = createIcon(MoreHorizontal)
export const IconTrash = createIcon(Trash2)
export const IconCopy = createIcon(Copy)
export const IconArrowUp = createIcon(ArrowUp)
export const IconArrowDown = createIcon(ArrowDown)
export const IconSignOut = createIcon(LogOut)
export const IconGear = createIcon(Settings)
export const IconPerson = createIcon(User)
export const IconEye = createIcon(Eye)
export const IconEyeOff = createIcon(EyeOff)
export const IconSun = createIcon(Sun)
export const IconMoon = createIcon(Moon)
export const IconDeviceDesktop = createIcon(Monitor)
export const IconGlobe = createIcon(Globe)
