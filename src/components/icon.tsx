import type { Icon as PhosphorIcon, IconWeight } from 'phosphor-react-native';
import { ArrowLeftIcon } from 'phosphor-react-native/src/icons/ArrowLeft';
import { ArrowRightIcon } from 'phosphor-react-native/src/icons/ArrowRight';
import { ArmchairIcon } from 'phosphor-react-native/src/icons/Armchair';
import { BathtubIcon } from 'phosphor-react-native/src/icons/Bathtub';
import { BedIcon } from 'phosphor-react-native/src/icons/Bed';
import { BuildingApartmentIcon } from 'phosphor-react-native/src/icons/BuildingApartment';
import { CalendarBlankIcon } from 'phosphor-react-native/src/icons/CalendarBlank';
import { CaretLeftIcon } from 'phosphor-react-native/src/icons/CaretLeft';
import { CaretRightIcon } from 'phosphor-react-native/src/icons/CaretRight';
import { CarIcon } from 'phosphor-react-native/src/icons/Car';
import { ChatTextIcon } from 'phosphor-react-native/src/icons/ChatText';
import { CheckIcon } from 'phosphor-react-native/src/icons/Check';
import { CoffeeIcon } from 'phosphor-react-native/src/icons/Coffee';
import { CookingPotIcon } from 'phosphor-react-native/src/icons/CookingPot';
import { DoorIcon } from 'phosphor-react-native/src/icons/Door';
import { DropIcon } from 'phosphor-react-native/src/icons/Drop';
import { EyeIcon } from 'phosphor-react-native/src/icons/Eye';
import { EyeSlashIcon } from 'phosphor-react-native/src/icons/EyeSlash';
import { FlagIcon } from 'phosphor-react-native/src/icons/Flag';
import { HeartIcon } from 'phosphor-react-native/src/icons/Heart';
import { HouseIcon } from 'phosphor-react-native/src/icons/House';
import { HouseLineIcon } from 'phosphor-react-native/src/icons/HouseLine';
import { ImageIcon } from 'phosphor-react-native/src/icons/Image';
import { KeyIcon } from 'phosphor-react-native/src/icons/Key';
import { LaptopIcon } from 'phosphor-react-native/src/icons/Laptop';
import { LightningIcon } from 'phosphor-react-native/src/icons/Lightning';
import { MagnifyingGlassIcon } from 'phosphor-react-native/src/icons/MagnifyingGlass';
import { MapTrifoldIcon } from 'phosphor-react-native/src/icons/MapTrifold';
import { MinusIcon } from 'phosphor-react-native/src/icons/Minus';
import { MoonIcon } from 'phosphor-react-native/src/icons/Moon';
import { PhoneIcon } from 'phosphor-react-native/src/icons/Phone';
import { PlantIcon } from 'phosphor-react-native/src/icons/Plant';
import { PlusIcon } from 'phosphor-react-native/src/icons/Plus';
import { SealCheckIcon } from 'phosphor-react-native/src/icons/SealCheck';
import { ShareNetworkIcon } from 'phosphor-react-native/src/icons/ShareNetwork';
import { ShieldCheckIcon } from 'phosphor-react-native/src/icons/ShieldCheck';
import { SignOutIcon } from 'phosphor-react-native/src/icons/SignOut';
import { SlidersHorizontalIcon } from 'phosphor-react-native/src/icons/SlidersHorizontal';
import { SnowflakeIcon } from 'phosphor-react-native/src/icons/Snowflake';
import { SquaresFourIcon } from 'phosphor-react-native/src/icons/SquaresFour';
import { SunIcon } from 'phosphor-react-native/src/icons/Sun';
import { SunHorizonIcon } from 'phosphor-react-native/src/icons/SunHorizon';
import { TelevisionIcon } from 'phosphor-react-native/src/icons/Television';
import { ThermometerHotIcon } from 'phosphor-react-native/src/icons/ThermometerHot';
import { TrashIcon } from 'phosphor-react-native/src/icons/Trash';
import { UserIcon } from 'phosphor-react-native/src/icons/User';
import { UsersIcon } from 'phosphor-react-native/src/icons/Users';
import { WallIcon } from 'phosphor-react-native/src/icons/Wall';
import { WhatsappLogoIcon } from 'phosphor-react-native/src/icons/WhatsappLogo';
import { WifiHighIcon } from 'phosphor-react-native/src/icons/WifiHigh';
import { WifiSlashIcon } from 'phosphor-react-native/src/icons/WifiSlash';
import { ArrowsLeftRightIcon } from 'phosphor-react-native/src/icons/ArrowsLeftRight';
import { CameraIcon } from 'phosphor-react-native/src/icons/Camera';
import { HandshakeIcon } from 'phosphor-react-native/src/icons/Handshake';
import { MapPinIcon } from 'phosphor-react-native/src/icons/MapPin';
import { PencilSimpleIcon } from 'phosphor-react-native/src/icons/PencilSimple';
import { PaperPlaneTiltIcon } from 'phosphor-react-native/src/icons/PaperPlaneTilt';
import { LockKeyOpenIcon } from 'phosphor-react-native/src/icons/LockKeyOpen';
import { XIcon } from 'phosphor-react-native/src/icons/X';

import { colors } from '@/theme/tokens';

/** One icon family. Each file is imported on its own to keep the app small. */
const icons = {
  back: ArrowLeftIcon,
  forward: ArrowRightIcon,
  previous: CaretLeftIcon,
  next: CaretRightIcon,
  close: XIcon,
  check: CheckIcon,
  plus: PlusIcon,
  minus: MinusIcon,
  search: MagnifyingGlassIcon,
  filters: SlidersHorizontalIcon,
  map: MapTrifoldIcon,
  heart: HeartIcon,
  share: ShareNetworkIcon,
  flag: FlagIcon,
  image: ImageIcon,
  offline: WifiSlashIcon,
  calendar: CalendarBlankIcon,
  key: KeyIcon,
  show: EyeIcon,
  hide: EyeSlashIcon,
  bed: BedIcon,
  bath: BathtubIcon,
  guests: UsersIcon,
  person: UserIcon,
  verified: SealCheckIcon,
  phone: PhoneIcon,
  whatsapp: WhatsappLogoIcon,
  sms: ChatTextIcon,
  signOut: SignOutIcon,
  trash: TrashIcon,
  morning: SunHorizonIcon,
  afternoon: SunIcon,
  evening: MoonIcon,
  swap: ArrowsLeftRightIcon,
  camera: CameraIcon,
  handshake: HandshakeIcon,
  pin: MapPinIcon,
  edit: PencilSimpleIcon,
  send: PaperPlaneTiltIcon,
  unlocked: LockKeyOpenIcon,
  all: SquaresFourIcon,
  house: HouseLineIcon,
  apartment: BuildingApartmentIcon,
  room: DoorIcon,
  'guest-house': CoffeeIcon,
  studio: LaptopIcon,
  home: HouseIcon,
  wifi: WifiHighIcon,
  parking: CarIcon,
  'backup-power': LightningIcon,
  'water-tank': DropIcon,
  security: ShieldCheckIcon,
  fence: WallIcon,
  kitchen: CookingPotIcon,
  'hot-water': ThermometerHotIcon,
  'air-con': SnowflakeIcon,
  tv: TelevisionIcon,
  garden: PlantIcon,
  furnished: ArmchairIcon,
} satisfies Record<string, PhosphorIcon>;

export type IconName = keyof typeof icons;

export const isIcon = (name: string): name is IconName => name in icons;

type Props = { name: IconName; size?: number; color?: string; weight?: IconWeight };

export function Icon({ name, size = 22, color, weight = 'regular' }: Props) {
  const Glyph = icons[name];
  // Two-tone icons are the illustrations of the app, so they carry its colour.
  const tint = color ?? (weight === 'duotone' ? colors.primary : colors.text);
  return (
    <Glyph size={size} color={tint} weight={weight} duotoneColor={tint} duotoneOpacity={0.18} />
  );
}
