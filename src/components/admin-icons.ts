// Every admin icon comes from here (Phosphor), so swapping one happens in one place. Names follow
// what the icon is used for. Duotone is set once in the admin shell; small control glyphs are
// pinned to regular.
import { createElement } from "react";
import {
  ArrowCounterClockwiseIcon,
  ArrowDownIcon,
  ArrowDownLeftIcon,
  ArrowDownRightIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowSquareOutIcon,
  ArrowUUpLeftIcon,
  ArrowUpIcon,
  ArrowUpRightIcon,
  BedIcon,
  BookmarkSimpleIcon,
  BuildingsIcon,
  CalendarDotsIcon,
  CalendarPlusIcon,
  CameraIcon,
  CaretDownIcon,
  CaretLeftIcon,
  CaretRightIcon,
  CaretUpDownIcon,
  CheckIcon,
  CheckCircleIcon,
  ClockIcon,
  ClockCounterClockwiseIcon,
  CompassIcon,
  CopyIcon,
  CreditCardIcon,
  DotsSixVerticalIcon,
  DotsThreeIcon,
  DownloadSimpleIcon,
  EnvelopeSimpleIcon,
  EyeIcon,
  EyeSlashIcon,
  FilePlusIcon,
  FileTextIcon,
  FlagIcon,
  GraduationCapIcon,
  HandshakeIcon,
  HouseIcon,
  ImageBrokenIcon,
  ImageSquareIcon,
  InfoIcon,
  KeyIcon,
  LinkSimpleIcon,
  ListIcon,
  LockIcon,
  MagnifyingGlassIcon,
  MapPinIcon,
  MegaphoneIcon,
  MinusIcon,
  MoneyIcon,
  NoteIcon,
  PaperclipIcon,
  PathIcon,
  PauseIcon,
  PencilSimpleIcon,
  PencilSimpleLineIcon,
  PhoneIcon,
  PlayIcon,
  PlusIcon,
  ProhibitIcon,
  ReceiptIcon,
  RocketLaunchIcon,
  SealCheckIcon,
  ShieldCheckIcon,
  ShuffleIcon,
  SidebarSimpleIcon,
  SignOutIcon,
  SlidersHorizontalIcon,
  SquaresFourIcon,
  StarIcon,
  TicketIcon,
  TrashIcon,
  UserIcon,
  UserCheckIcon,
  UserGearIcon,
  UserMinusIcon,
  UserPlusIcon,
  UsersIcon,
  WalletIcon,
  WarningIcon,
  WarningCircleIcon,
  XIcon,
  XCircleIcon,
  type Icon,
  type IconProps,
} from "@phosphor-icons/react";

export type AdminIcon = Icon;

const plain = (Glyph: Icon): Icon => {
  const Regular = ((props: IconProps) =>
    createElement(Glyph, { weight: "regular", ...props })) as unknown as Icon;
  return Regular;
};

export const AlertCircle: AdminIcon = WarningCircleIcon;
export const AlertTriangle: AdminIcon = WarningIcon;
export const BadgeCheck: AdminIcon = SealCheckIcon;
export const Ban: AdminIcon = ProhibitIcon;
export const Banknote: AdminIcon = MoneyIcon;
export const BedDouble: AdminIcon = BedIcon;
export const Bookmark: AdminIcon = BookmarkSimpleIcon;
export const Building2: AdminIcon = BuildingsIcon;
export const CalendarDays: AdminIcon = CalendarDotsIcon;
export const CalendarPlus: AdminIcon = CalendarPlusIcon;
export const Camera: AdminIcon = CameraIcon;
export const CheckCircle2: AdminIcon = CheckCircleIcon;
export const CircleCheck: AdminIcon = CheckCircleIcon;
export const Clock: AdminIcon = ClockIcon;
export const Compass: AdminIcon = CompassIcon;
export const Copy: AdminIcon = CopyIcon;
export const CreditCard: AdminIcon = CreditCardIcon;
export const Download: AdminIcon = DownloadSimpleIcon;
export const ExternalLink: AdminIcon = ArrowSquareOutIcon;
export const Eye: AdminIcon = EyeIcon;
export const EyeOff: AdminIcon = EyeSlashIcon;
export const FilePlus2: AdminIcon = FilePlusIcon;
export const FileText: AdminIcon = FileTextIcon;
export const Flag: AdminIcon = FlagIcon;
export const GraduationCap: AdminIcon = GraduationCapIcon;
export const GripVertical: AdminIcon = DotsSixVerticalIcon;
export const Handshake: AdminIcon = HandshakeIcon;
export const History: AdminIcon = ClockCounterClockwiseIcon;
export const Home: AdminIcon = HouseIcon;
export const ImageOff: AdminIcon = ImageBrokenIcon;
export const ImagePlus: AdminIcon = ImageSquareIcon;
export const Info: AdminIcon = InfoIcon;
export const KeyRound: AdminIcon = KeyIcon;
export const LayoutDashboard: AdminIcon = SquaresFourIcon;
export const Link2: AdminIcon = LinkSimpleIcon;
export const Lock: AdminIcon = LockIcon;
export const Mail: AdminIcon = EnvelopeSimpleIcon;
export const MapPin: AdminIcon = MapPinIcon;
export const Megaphone: AdminIcon = MegaphoneIcon;
export const PanelRightOpen: AdminIcon = SidebarSimpleIcon;
export const Paperclip: AdminIcon = PaperclipIcon;
export const Pause: AdminIcon = PauseIcon;
export const PenLine: AdminIcon = PencilSimpleLineIcon;
export const Pencil: AdminIcon = PencilSimpleIcon;
export const Phone: AdminIcon = PhoneIcon;
export const Play: AdminIcon = PlayIcon;
export const ReceiptText: AdminIcon = ReceiptIcon;
export const Rocket: AdminIcon = RocketLaunchIcon;
export const Route: AdminIcon = PathIcon;
export const Search: AdminIcon = MagnifyingGlassIcon;
export const ShieldCheck: AdminIcon = ShieldCheckIcon;
export const Shuffle: AdminIcon = ShuffleIcon;
export const SlidersHorizontal: AdminIcon = SlidersHorizontalIcon;
export const Star: AdminIcon = StarIcon;
export const StickyNote: AdminIcon = NoteIcon;
export const Ticket: AdminIcon = TicketIcon;
export const Trash2: AdminIcon = TrashIcon;
export const UserMinus: AdminIcon = UserMinusIcon;
export const UserPlus: AdminIcon = UserPlusIcon;
export const UserRound: AdminIcon = UserIcon;
export const UserRoundCheck: AdminIcon = UserCheckIcon;
export const UserRoundPen: AdminIcon = UserGearIcon;
export const UserX: AdminIcon = UserMinusIcon;
export const Users: AdminIcon = UsersIcon;
export const Wallet: AdminIcon = WalletIcon;
export const XCircle: AdminIcon = XCircleIcon;
export const SignOut: AdminIcon = SignOutIcon;

export const ArrowDown: AdminIcon = plain(ArrowDownIcon);
export const ArrowDownLeft: AdminIcon = plain(ArrowDownLeftIcon);
export const ArrowDownRight: AdminIcon = plain(ArrowDownRightIcon);
export const ArrowLeft: AdminIcon = plain(ArrowLeftIcon);
export const ArrowRight: AdminIcon = plain(ArrowRightIcon);
export const ArrowUp: AdminIcon = plain(ArrowUpIcon);
export const ArrowUpRight: AdminIcon = plain(ArrowUpRightIcon);
export const Check: AdminIcon = plain(CheckIcon);
export const ChevronDown: AdminIcon = plain(CaretDownIcon);
export const ChevronLeft: AdminIcon = plain(CaretLeftIcon);
export const ChevronRight: AdminIcon = plain(CaretRightIcon);
export const ChevronsUpDown: AdminIcon = plain(CaretUpDownIcon);
export const Menu: AdminIcon = plain(ListIcon);
export const Minus: AdminIcon = plain(MinusIcon);
export const MoreHorizontal: AdminIcon = plain(DotsThreeIcon);
export const Plus: AdminIcon = plain(PlusIcon);
export const RotateCcw: AdminIcon = plain(ArrowCounterClockwiseIcon);
export const Undo2: AdminIcon = plain(ArrowUUpLeftIcon);
export const X: AdminIcon = plain(XIcon);
