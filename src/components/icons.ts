// Every public-page icon comes from here (Phosphor), so swapping one happens in one place. Duotone
// is set once at the root; small control glyphs are pinned to regular.
import { createElement } from "react";
import {
  ArrowClockwiseIcon as PhArrowClockwise,
  ArrowCounterClockwiseIcon as PhArrowCounterClockwise,
  ArrowElbowDownLeftIcon as PhArrowElbowDownLeft,
  ArrowLeftIcon as PhArrowLeft,
  ArrowRightIcon as PhArrowRight,
  ArrowSquareOutIcon as PhArrowSquareOut,
  ArrowUpRightIcon as PhArrowUpRight,
  ArrowsOutIcon as PhArrowsOut,
  BedIcon as PhBed,
  BellIcon as PhBell,
  BookOpenIcon as PhBookOpen,
  BuildingsIcon as PhBuildings,
  CalendarDotsIcon as PhCalendarDots,
  CaretDownIcon as PhCaretDown,
  CaretLeftIcon as PhCaretLeft,
  CaretRightIcon as PhCaretRight,
  ChatCircleIcon as PhChatCircle,
  ChatTextIcon as PhChatText,
  CheckIcon as PhCheck,
  CheckCircleIcon as PhCheckCircle,
  CigaretteSlashIcon as PhCigaretteSlash,
  CircleNotchIcon as PhCircleNotch,
  ClockIcon as PhClock,
  ClockCounterClockwiseIcon as PhClockCounterClockwise,
  CookingPotIcon as PhCookingPot,
  CopyIcon as PhCopy,
  SquaresFourIcon as PhSquaresFour,
  CouchIcon as PhCouch,
  CreditCardIcon as PhCreditCard,
  CarIcon as PhCar,
  DeviceMobileIcon as PhDeviceMobile,
  DownloadSimpleIcon as PhDownloadSimple,
  DropIcon as PhDrop,
  EnvelopeSimpleIcon as PhEnvelopeSimple,
  EyeIcon as PhEye,
  EyeSlashIcon as PhEyeSlash,
  FileTextIcon as PhFileText,
  FlagIcon as PhFlag,
  GlobeIcon as PhGlobe,
  GraduationCapIcon as PhGraduationCap,
  HeartIcon as PhHeart,
  HouseIcon as PhHouse,
  KeyIcon as PhKey,
  LifebuoyIcon as PhLifebuoy,
  LightningIcon as PhLightning,
  ListIcon as PhList,
  LockIcon as PhLock,
  MagnifyingGlassIcon as PhMagnifyingGlass,
  MagnifyingGlassMinusIcon as PhMagnifyingGlassMinus,
  MapPinIcon as PhMapPin,
  PauseIcon as PhPause,
  PawPrintIcon as PhPawPrint,
  PencilSimpleIcon as PhPencilSimple,
  PhoneIcon as PhPhone,
  PlayIcon as PhPlay,
  StarIcon as PhStar,
  PlusIcon as PhPlus,
  ReceiptIcon as PhReceipt,
  SealCheckIcon as PhSealCheck,
  ShareNetworkIcon as PhShareNetwork,
  ShieldCheckIcon as PhShieldCheck,
  SignInIcon as PhSignIn,
  SignOutIcon as PhSignOut,
  SlidersHorizontalIcon as PhSlidersHorizontal,
  SparkleIcon as PhSparkle,
  SpeakerHighIcon as PhSpeakerHigh,
  ThumbsDownIcon as PhThumbsDown,
  ThumbsUpIcon as PhThumbsUp,
  TelevisionIcon as PhTelevision,
  TagIcon as PhTag,
  TreeIcon as PhTree,
  UserIcon as PhUser,
  UsersIcon as PhUsers,
  UsersThreeIcon as PhUsersThree,
  WarningCircleIcon as PhWarningCircle,
  WashingMachineIcon as PhWashingMachine,
  WifiHighIcon as PhWifiHigh,
  WifiSlashIcon as PhWifiSlash,
  XIcon as PhX,
  type Icon,
} from "@phosphor-icons/react";

export type { Icon };

const regular = (Glyph: Icon) =>
  ((props: Parameters<Icon>[0]) =>
    createElement(Glyph, { weight: "regular", ...props })) as unknown as Icon;

export const ArrowLeft = regular(PhArrowLeft);
export const ArrowRight = regular(PhArrowRight);
export const ArrowUpRight = regular(PhArrowUpRight);
export const Check = regular(PhCheck);
export const ChevronDown = regular(PhCaretDown);
export const ChevronLeft = regular(PhCaretLeft);
export const ChevronRight = regular(PhCaretRight);
export const CornerDownLeft = regular(PhArrowElbowDownLeft);
export const Expand = regular(PhArrowsOut);
export const Loader2 = regular(PhCircleNotch);
export const Menu = regular(PhList);
export const Plus = regular(PhPlus);
export const RotateCcw = regular(PhArrowCounterClockwise);
export const RotateCw = regular(PhArrowClockwise);
export const X = regular(PhX);
export const BackIcon = regular(PhArrowLeft);
export const CaretDown = regular(PhCaretDown);
export const CaretRight = regular(PhCaretRight);
export const Close = regular(PhX);

export const AlertCircle = PhWarningCircle;
export const BadgeCheck = PhSealCheck;
export const BedDouble = PhBed;
export const BookOpen = PhBookOpen;
export const Building2 = PhBuildings;
export const CalendarDays = PhCalendarDots;
export const CheckCircle2 = PhCheckCircle;
export const CigaretteOff = PhCigaretteSlash;
export const Clock = PhClock;
export const CookingPot = PhCookingPot;
export const Copy = PhCopy;
export const CreditCard = PhCreditCard;
export const Car = PhCar;
export const Download = PhDownloadSimple;
export const Drop = PhDrop;
export const ExternalLink = PhArrowSquareOut;
export const Eye = PhEye;
export const EyeOff = PhEyeSlash;
export const FileText = PhFileText;
export const Flag = PhFlag;
export const Globe = PhGlobe;
export const GraduationCap = PhGraduationCap;
export const Heart = PhHeart;
export const History = PhClockCounterClockwise;
export const Home = PhHouse;
export const KeyRound = PhKey;
export const LayoutDashboard = PhSquaresFour;
export const LifeBuoy = PhLifebuoy;
export const Lightning = PhLightning;
export const Lock = PhLock;
export const LogIn = PhSignIn;
export const LogOut = PhSignOut;
export const Mail = PhEnvelopeSimple;
export const MapPin = PhMapPin;
export const MessageCircle = PhChatCircle;
export const MessageSquareText = PhChatText;
export const Pause = PhPause;
export const PawPrint = PhPawPrint;
export const Pencil = PhPencilSimple;
export const Phone = PhPhone;
export const Play = PhPlay;
export const Star = PhStar;
export const ReceiptText = PhReceipt;
export const Search = PhMagnifyingGlass;
export const SearchX = PhMagnifyingGlassMinus;
export const Share = PhShareNetwork;
export const Share2 = PhShareNetwork;
export const ShieldCheck = PhShieldCheck;
export const Smartphone = PhDeviceMobile;
export const Sofa = PhCouch;
export const Sparkles = PhSparkle;
export const ThumbsDown = PhThumbsDown;
export const ThumbsUp = PhThumbsUp;
export const Television = PhTelevision;
export const Tree = PhTree;
export const UserRound = PhUser;
export const Users = PhUsers;
export const UsersRound = PhUsersThree;
export const Volume2 = PhSpeakerHigh;
export const WashingMachine = PhWashingMachine;
export const Wifi = PhWifiHigh;
export const WifiOff = PhWifiSlash;
export const HomeIcon = PhHouse;
export const SearchIcon = PhMagnifyingGlass;
export const SaveIcon = PhHeart;
export const ShareIcon = PhShareNetwork;
export const ErrorIcon = PhWarningCircle;
export const NotifyIcon = PhBell;
export const PromiseIcon = PhShieldCheck;
export const RoomIcon = PhBed;
export const HomeTypeIcon = PhBuildings;
export const PriceIcon = PhTag;
export const GenderIcon = PhUsersThree;
export const FiltersIcon = PhSlidersHorizontal;
