import {
  Activity,
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Bell,
  Bot,
  Box,
  Brain,
  Building2,
  ChartColumn,
  ChartPie,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  ChevronsUpDown,
  ChevronUp,
  Circle,
  CircleCheck,
  CircleHelp,
  Clock,
  CloudDownload,
  Command,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileCode,
  FileCog,
  FileText,
  Fingerprint,
  Folder,
  Gauge,
  GitCompare,
  GitFork,
  Github,
  Globe,
  GripVertical,
  History,
  Inbox,
  KeyRound,
  Laptop,
  Layers,
  LayoutDashboard,
  Lock,
  LogOut,
  type LucideIcon,
  Maximize2,
  MessageSquare,
  Mic,
  Monitor,
  Moon,
  MoreHorizontal,
  MoveHorizontal,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Pause,
  Pencil,
  Play,
  Plus,
  Power,
  RefreshCw,
  RotateCcw,
  Rows3,
  Search,
  Server,
  Settings,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Sparkle,
  Sparkles,
  Square,
  SquareTerminal,
  Star,
  Sun,
  Tag,
  Terminal,
  TextCursorInput,
  Trash2,
  User,
  UserRound,
  UsersRound,
  Wallet,
  X,
  Zap,
} from 'lucide-react'
import type { ComponentProps, ReactNode } from 'react'

type IconProps = Omit<ComponentProps<'svg'>, 'ref'> & { size?: 12 | 14 | 16 | 20 | 24 }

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
export const IconBell = createIcon(Bell)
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
export const IconCircle = createIcon(Circle)
export const IconCircleCheck = createIcon(CircleCheck)
export const IconHelp = createIcon(CircleHelp)
export const IconClock = createIcon(Clock)
export const IconFileCode = createIcon(FileCode)
export const IconFolder = createIcon(Folder)
export const IconFork = createIcon(GitFork)
export const IconHistory = createIcon(History)
export const IconLayers = createIcon(Layers)
export const IconLock = createIcon(Lock)
export const IconPackage = createIcon(Package)
export const IconServer = createIcon(Server)
export const IconInbox = createIcon(Inbox)
export const IconShieldCheck = createIcon(ShieldCheck)
export const IconSparkle = createIcon(Sparkle)
export const IconStop = createIcon(Square)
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
export const IconExpand = createIcon(Maximize2)
export const IconFileText = createIcon(FileText)
export const IconLineInFile = createIcon(TextCursorInput)
export const IconPower = createIcon(Power)
export const IconUserRound = createIcon(UserRound)
export const IconCloudDownload = createIcon(CloudDownload)
export const IconSliders = createIcon(SlidersHorizontal)
export const IconTemplate = createIcon(FileCog)
export const IconGroup = createIcon(UsersRound)
export const IconAssert = createIcon(ShieldAlert)
export const IconGitHub = createIcon(Github)

export function IconGoogle({ size = DEFAULT_SIZE, ...props }: IconProps): ReactNode {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      {...props}
    >
      <path d="M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.133 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.76-.053-1.467-.173-2.053H12.48z" />
    </svg>
  )
}
export const IconMic = createIcon(Mic)
export const IconChart = createIcon(ChartColumn)
export const IconBoard = createIcon(LayoutDashboard)
export const IconResize = createIcon(MoveHorizontal)
export const IconReset = createIcon(RotateCcw)
export const IconPie = createIcon(ChartPie)
export const IconActivity = createIcon(Activity)
export const IconGauge = createIcon(Gauge)
export const IconRailCollapse = createIcon(PanelLeftClose)
export const IconRailExpand = createIcon(PanelLeftOpen)
export const IconCommand = createIcon(Command)
export const IconChevronUp = createIcon(ChevronUp)
export const IconFingerprint = createIcon(Fingerprint)
export const IconRows = createIcon(Rows3)
export const IconBrain = createIcon(Brain)
export const IconBuilding = createIcon(Building2)
export const IconRefresh = createIcon(RefreshCw)
export const IconStar = createIcon(Star)
export const IconBot = createIcon(Bot)
export const IconExternal = createIcon(ExternalLink)
export const IconKey = createIcon(KeyRound)
export const IconMessage = createIcon(MessageSquare)
export const IconPause = createIcon(Pause)
export const IconPlay = createIcon(Play)
export const IconWallet = createIcon(Wallet)
