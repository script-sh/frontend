import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Box,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  ChevronsUpDown,
  CircleCheck,
  Clock,
  CloudDownload,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileCode,
  FileCog,
  FileText,
  Folder,
  GitCompare,
  GitFork,
  Globe,
  GripVertical,
  History,
  Laptop,
  Layers,
  Lock,
  LogOut,
  type LucideIcon,
  Monitor,
  Moon,
  MoreHorizontal,
  Package,
  Pencil,
  Plus,
  Power,
  Search,
  Server,
  Settings,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  SquareTerminal,
  Sun,
  Tag,
  Terminal,
  TextCursorInput,
  Trash2,
  User,
  UserRound,
  UsersRound,
  X,
  Zap,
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
export const IconArrowRight = createIcon(ArrowRight)
export const IconBox = createIcon(Box)
export const IconChevronsUpDown = createIcon(ChevronsUpDown)
export const IconCircleCheck = createIcon(CircleCheck)
export const IconClock = createIcon(Clock)
export const IconFileCode = createIcon(FileCode)
export const IconFolder = createIcon(Folder)
export const IconFork = createIcon(GitFork)
export const IconHistory = createIcon(History)
export const IconLayers = createIcon(Layers)
export const IconLock = createIcon(Lock)
export const IconPackage = createIcon(Package)
export const IconServer = createIcon(Server)
export const IconShieldCheck = createIcon(ShieldCheck)
export const IconSparkles = createIcon(Sparkles)
export const IconSquareTerminal = createIcon(SquareTerminal)
export const IconTerminal = createIcon(Terminal)
export const IconZap = createIcon(Zap)
export const IconPencil = createIcon(Pencil)
export const IconDownload = createIcon(Download)
export const IconCompare = createIcon(GitCompare)
export const IconSearch = createIcon(Search)
export const IconTag = createIcon(Tag)
export const IconClose = createIcon(X)
export const IconFileText = createIcon(FileText)
export const IconLineInFile = createIcon(TextCursorInput)
export const IconPower = createIcon(Power)
export const IconUserRound = createIcon(UserRound)
export const IconCloudDownload = createIcon(CloudDownload)
export const IconSliders = createIcon(SlidersHorizontal)
export const IconTemplate = createIcon(FileCog)
export const IconGroup = createIcon(UsersRound)
export const IconAssert = createIcon(ShieldAlert)
