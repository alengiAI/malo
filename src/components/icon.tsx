import type { LucideIcon } from 'lucide-react-native';
import Armchair from 'lucide-react-native/icons/armchair';
import ArrowLeft from 'lucide-react-native/icons/arrow-left';
import ArrowLeftRight from 'lucide-react-native/icons/arrow-left-right';
import ArrowRight from 'lucide-react-native/icons/arrow-right';
import BadgeCheck from 'lucide-react-native/icons/badge-check';
import Bath from 'lucide-react-native/icons/bath';
import BedDouble from 'lucide-react-native/icons/bed-double';
import BrickWall from 'lucide-react-native/icons/brick-wall';
import Building2 from 'lucide-react-native/icons/building-2';
import CalendarDays from 'lucide-react-native/icons/calendar-days';
import Camera from 'lucide-react-native/icons/camera';
import Car from 'lucide-react-native/icons/car';
import Check from 'lucide-react-native/icons/check';
import ChevronDown from 'lucide-react-native/icons/chevron-down';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import CookingPot from 'lucide-react-native/icons/cooking-pot';
import DoorOpen from 'lucide-react-native/icons/door-open';
import Droplets from 'lucide-react-native/icons/droplets';
import Eye from 'lucide-react-native/icons/eye';
import EyeOff from 'lucide-react-native/icons/eye-off';
import Flag from 'lucide-react-native/icons/flag';
import Handshake from 'lucide-react-native/icons/handshake';
import Heart from 'lucide-react-native/icons/heart';
import Hotel from 'lucide-react-native/icons/hotel';
import House from 'lucide-react-native/icons/house';
import Image from 'lucide-react-native/icons/image';
import KeyRound from 'lucide-react-native/icons/key-round';
import LayoutGrid from 'lucide-react-native/icons/layout-grid';
import LockOpen from 'lucide-react-native/icons/lock-open';
import LogOut from 'lucide-react-native/icons/log-out';
import Map from 'lucide-react-native/icons/map';
import MapPin from 'lucide-react-native/icons/map-pin';
import MessageSquareText from 'lucide-react-native/icons/message-square-text';
import Minus from 'lucide-react-native/icons/minus';
import Moon from 'lucide-react-native/icons/moon';
import Pencil from 'lucide-react-native/icons/pencil';
import Phone from 'lucide-react-native/icons/phone';
import Plus from 'lucide-react-native/icons/plus';
import Search from 'lucide-react-native/icons/search';
import Send from 'lucide-react-native/icons/send';
import Share2 from 'lucide-react-native/icons/share-2';
import ShieldCheck from 'lucide-react-native/icons/shield-check';
import ShowerHead from 'lucide-react-native/icons/shower-head';
import SlidersHorizontal from 'lucide-react-native/icons/sliders-horizontal';
import Smartphone from 'lucide-react-native/icons/smartphone';
import Snowflake from 'lucide-react-native/icons/snowflake';
import Sofa from 'lucide-react-native/icons/sofa';
import Sun from 'lucide-react-native/icons/sun';
import Sunrise from 'lucide-react-native/icons/sunrise';
import Trash2 from 'lucide-react-native/icons/trash-2';
import Trees from 'lucide-react-native/icons/trees';
import Tv from 'lucide-react-native/icons/tv';
import UserRound from 'lucide-react-native/icons/user-round';
import UsersRound from 'lucide-react-native/icons/users-round';
import Wifi from 'lucide-react-native/icons/wifi';
import WifiOff from 'lucide-react-native/icons/wifi-off';
import X from 'lucide-react-native/icons/x';
import Zap from 'lucide-react-native/icons/zap';
import Svg, { Path } from 'react-native-svg';

import { useTheme } from '@/theme/theme';

/** Lucide has no company logos, so this is WhatsApp's own, from Simple Icons. */
function WhatsApp({ size, color }: { size: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="-1 -1 26 26">
      <Path
        fill={color}
        d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"
      />
    </Svg>
  );
}

/** One icon family, Lucide. Each file is imported on its own to keep the app small. */
const icons = {
  back: ArrowLeft,
  forward: ArrowRight,
  previous: ChevronLeft,
  next: ChevronRight,
  down: ChevronDown,
  close: X,
  check: Check,
  plus: Plus,
  minus: Minus,
  search: Search,
  filters: SlidersHorizontal,
  map: Map,
  heart: Heart,
  share: Share2,
  flag: Flag,
  image: Image,
  offline: WifiOff,
  calendar: CalendarDays,
  key: KeyRound,
  show: Eye,
  hide: EyeOff,
  bed: BedDouble,
  bath: Bath,
  guests: UsersRound,
  person: UserRound,
  verified: BadgeCheck,
  phone: Phone,
  whatsapp: WhatsApp,
  sms: MessageSquareText,
  signOut: LogOut,
  trash: Trash2,
  morning: Sunrise,
  afternoon: Sun,
  evening: Moon,
  light: Sun,
  dark: Moon,
  system: Smartphone,
  swap: ArrowLeftRight,
  camera: Camera,
  handshake: Handshake,
  pin: MapPin,
  edit: Pencil,
  send: Send,
  unlocked: LockOpen,
  all: LayoutGrid,
  house: House,
  apartment: Building2,
  room: DoorOpen,
  'guest-house': Hotel,
  studio: Sofa,
  home: House,
  wifi: Wifi,
  parking: Car,
  'backup-power': Zap,
  'water-tank': Droplets,
  security: ShieldCheck,
  fence: BrickWall,
  kitchen: CookingPot,
  'hot-water': ShowerHead,
  'air-con': Snowflake,
  tv: Tv,
  garden: Trees,
  furnished: Armchair,
} satisfies Record<string, LucideIcon | typeof WhatsApp>;

export type IconName = keyof typeof icons;

export const isIcon = (name: string): name is IconName => name in icons;

/** Lines stay about 2 points thick at every size, so a big icon is never heavier than a small one. */
const lineWidth = (size: number) => (Math.min(Math.max(size / 12, 1.75), 2) * 24) / size;

type Props = { name: IconName; size?: number; color?: string; fill?: string };

export function Icon({ name, size = 22, color, fill = 'none' }: Props) {
  const { colors } = useTheme();
  const Glyph = icons[name];
  return (
    <Glyph size={size} color={color ?? colors.text} fill={fill} strokeWidth={lineWidth(size)} />
  );
}
