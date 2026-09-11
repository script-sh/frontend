import {
  AlertTriangle,
  Check,
  ChevronDown,
  Eye,
  EyeOff,
  Globe,
  Laptop,
  LogOut,
  type LucideIcon,
  Monitor,
  Moon,
  Settings,
  Sun,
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
export const IconSignOut = createIcon(LogOut)
export const IconGear = createIcon(Settings)
export const IconPerson = createIcon(User)
export const IconEye = createIcon(Eye)
export const IconEyeOff = createIcon(EyeOff)
export const IconSun = createIcon(Sun)
export const IconMoon = createIcon(Moon)
export const IconDeviceDesktop = createIcon(Monitor)
export const IconGlobe = createIcon(Globe)
