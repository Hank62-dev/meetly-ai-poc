/** Bộ icon của cả web (Phosphor, nét tròn hai tông). Đổi bộ khác thì chỉ sửa file này. */
import {
  ArrowDownIcon, ArrowRightIcon, CalendarPlusIcon, CalendarStarIcon, CaretDownIcon,
  CaretLeftIcon, CaretRightIcon, ChatCircleDotsIcon, CheckIcon, ClosedCaptioningIcon, CopyIcon, DotsThreeOutlineIcon, DownloadSimpleIcon,
  HandPalmIcon, ImageSquareIcon, LinkSimpleIcon, MagicWandIcon, MicrophoneIcon, MicrophoneSlashIcon, MoonStarsIcon,
  PaperPlaneRightIcon, PhoneDisconnectIcon, PushPinIcon, PushPinSlashIcon, QuestionIcon, RobotIcon, MonitorArrowUpIcon, SidebarSimpleIcon, SmileyIcon, SparkleIcon, SquaresFourIcon,
  SubtitlesSlashIcon, SunIcon, TrashIcon, UserMinusIcon, UsersIcon, VideoCameraIcon, VideoCameraSlashIcon, XIcon,
  type Icon, type IconProps, type IconWeight,
} from '@phosphor-icons/react'

function themed(Source: Icon, weight: IconWeight = 'duotone') {
  return function ThemedIcon({ className, ...props }: IconProps) {
    return <Source weight={weight} className={className ? `icon ${className}` : 'icon'} {...props} />
  }
}

export const ArrowDown = /*@__PURE__*/ themed(ArrowDownIcon, 'bold')
export const ArrowRight = /*@__PURE__*/ themed(ArrowRightIcon, 'bold')
export const Bot = /*@__PURE__*/ themed(RobotIcon)
export const CalendarClock = /*@__PURE__*/ themed(CalendarStarIcon)
export const CalendarPlus = /*@__PURE__*/ themed(CalendarPlusIcon)
export const Captions = /*@__PURE__*/ themed(ClosedCaptioningIcon)
export const CaptionsOff = /*@__PURE__*/ themed(SubtitlesSlashIcon)
export const Check = /*@__PURE__*/ themed(CheckIcon, 'bold')
export const ChevronDown = /*@__PURE__*/ themed(CaretDownIcon, 'bold')
export const ChevronLeft = /*@__PURE__*/ themed(CaretLeftIcon, 'bold')
export const ChevronRight = /*@__PURE__*/ themed(CaretRightIcon, 'bold')
export const Copy = /*@__PURE__*/ themed(CopyIcon)
export const Download = /*@__PURE__*/ themed(DownloadSimpleIcon)
export const Hand = /*@__PURE__*/ themed(HandPalmIcon)
export const ImagePlus = /*@__PURE__*/ themed(ImageSquareIcon)
export const Link2 = /*@__PURE__*/ themed(LinkSimpleIcon, 'bold')
export const MessageSquare = /*@__PURE__*/ themed(ChatCircleDotsIcon)
export const Mic = /*@__PURE__*/ themed(MicrophoneIcon)
export const MicOff = /*@__PURE__*/ themed(MicrophoneSlashIcon)
export const Moon = /*@__PURE__*/ themed(MoonStarsIcon)
export const PanelRight = /*@__PURE__*/ themed(SidebarSimpleIcon)
export const PhoneOff = /*@__PURE__*/ themed(PhoneDisconnectIcon, 'fill')
export const ScreenShare = /*@__PURE__*/ themed(MonitorArrowUpIcon)
export const ScreenShareOff = /*@__PURE__*/ themed(MonitorArrowUpIcon, 'fill')
export const SendHorizontal = /*@__PURE__*/ themed(PaperPlaneRightIcon, 'fill')
export const SmilePlus = /*@__PURE__*/ themed(SmileyIcon)
export const Sparkles = /*@__PURE__*/ themed(SparkleIcon)
export const Sun = /*@__PURE__*/ themed(SunIcon)
export const Trash2 = /*@__PURE__*/ themed(TrashIcon)
export const Users = /*@__PURE__*/ themed(UsersIcon)
export const Video = /*@__PURE__*/ themed(VideoCameraIcon)
export const VideoOff = /*@__PURE__*/ themed(VideoCameraSlashIcon)
export const WandSparkles = /*@__PURE__*/ themed(MagicWandIcon)
export const X = /*@__PURE__*/ themed(XIcon, 'bold')
export const LayoutGrid = /*@__PURE__*/ themed(SquaresFourIcon)
export const Pin = /*@__PURE__*/ themed(PushPinIcon, 'fill')
export const PinOff = /*@__PURE__*/ themed(PushPinSlashIcon, 'fill')
export const UserMinus = /*@__PURE__*/ themed(UserMinusIcon)
export const More = /*@__PURE__*/ themed(DotsThreeOutlineIcon, 'fill')
export const Question = /*@__PURE__*/ themed(QuestionIcon, 'fill')
