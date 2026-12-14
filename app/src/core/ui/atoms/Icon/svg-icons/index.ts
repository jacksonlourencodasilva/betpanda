import { chevronLeft } from "./chevronLeft";
import { lightning } from "./lightning";
import { withdraw } from "./withdraw";
import { deposit } from "./deposit";
import { questionMark } from "./questionMark";
import { info } from "./info";
import { link } from "./link";
import { copy } from "./copy";
import { checkmark } from "./checkmark";
import { checkbox } from "./checkbox";
import { gift } from "./gift";
import { cashbackCoin } from "./cashbackCoin";
import { google } from "./google";
import { discord } from "./discord";
import { telegram } from "./telegram";
import { profile } from "./profile";
import { close } from "./close";
import { chartMixedSolidFull } from "./chartMixedSolidFull";
import { lock } from "./lock";
import { eyeSlash } from "./eyeSlash";
import { referAFriend } from "./referAFriend";
import { materialAccountBalanceWallet } from "./materialAccountBalanceWallet";
import { materialAccountCircle } from "./materialAccountCircle";
import { materialAdd } from "./materialAdd";
import { materialArrowBack } from "./materialArrowBack";
import { materialArrowDropDown } from "./materialArrowDropDown";
import { materialArrowDropUp } from "./materialArrowDropUp";
import { materialCardGiftcard } from "./materialCardGiftcard";
import { materialCheck } from "./materialCheck";
import { materialCheckBox } from "./materialCheckBox";
import { materialCheckBoxOutlineBlank } from "./materialCheckBoxOutlineBlank";
import { materialChevronLeft } from "./materialChevronLeft";
import { materialChevronRight } from "./materialChevronRight";
import { materialClose } from "./materialClose";
import { materialContentCopy } from "./materialContentCopy";
import { materialCreditCard } from "./materialCreditCard";
import { materialDelete } from "./materialDelete";
import { materialDevices } from "./materialDevices";
import { materialDoNotDisturbOn } from "./materialDoNotDisturbOn";
import { materialEdit } from "./materialEdit";
import { materialEmojiEvents } from "./materialEmojiEvents";
import { materialExpandMore } from "./materialExpandMore";
import { materialFavorite } from "./materialFavorite";
import { materialFavoriteBorder } from "./materialFavoriteBorder";
import { materialFormatListBulleted } from "./materialFormatListBulleted";
import { materialGavel } from "./materialGavel";
import { materialInfo } from "./materialInfo";
import { materialLanguage } from "./materialLanguage";
import { materialLocalActivity } from "./materialLocalActivity";
import { materialLock } from "./materialLock";
import { materialLogout } from "./materialLogout";
import { materialMail } from "./materialMail";
import { materialMailOutline } from "./materialMailOutline";
import { materialMenu } from "./materialMenu";
import { materialMilitaryTech } from "./materialMilitaryTech";
import { materialPerson } from "./materialPerson";
import { materialPlayCircleFilled } from "./materialPlayCircleFilled";
import { materialRadar } from "./materialRadar";
import { materialSchedule } from "./materialSchedule";
import { materialSearch } from "./materialSearch";
import { materialSettings } from "./materialSettings";
import { materialSportsBaseball } from "./materialSportsBaseball";
import { materialTabletMac } from "./materialTabletMac";
import { materialVisibility } from "./materialVisibility";
import { materialVisibilityOff } from "./materialVisibilityOff";

/**
 * The closed set of chrome/UI icons. One module per icon so the registry stays
 * readable as it grows; the lookup below is by runtime name, so bundlers cannot
 * eliminate unused entries — an import-the-icon API would be needed for that.
 *
 * `material*` entries are verbatim outlines from the Material Icons font and
 * must match its glyph outlines exactly — regenerate, never hand-edit them.
 * Source, mapping and method: ../README.md.
 */
export const SVG_ICONS = {
  chevronLeft,
  lightning,
  withdraw,
  deposit,
  questionMark,
  info,
  link,
  copy,
  checkmark,
  checkbox,
  gift,
  cashbackCoin,
  google,
  discord,
  telegram,
  profile,
  close,
  chartMixedSolidFull,
  lock,
  eyeSlash,
  referAFriend,
  materialAccountBalanceWallet,
  materialAccountCircle,
  materialAdd,
  materialArrowBack,
  materialArrowDropDown,
  materialArrowDropUp,
  materialCardGiftcard,
  materialCheck,
  materialCheckBox,
  materialCheckBoxOutlineBlank,
  materialChevronLeft,
  materialChevronRight,
  materialClose,
  materialContentCopy,
  materialCreditCard,
  materialDelete,
  materialDevices,
  materialDoNotDisturbOn,
  materialEdit,
  materialEmojiEvents,
  materialExpandMore,
  materialFavorite,
  materialFavoriteBorder,
  materialFormatListBulleted,
  materialGavel,
  materialInfo,
  materialLanguage,
  materialLocalActivity,
  materialLock,
  materialLogout,
  materialMail,
  materialMailOutline,
  materialMenu,
  materialMilitaryTech,
  materialPerson,
  materialPlayCircleFilled,
  materialRadar,
  materialSchedule,
  materialSearch,
  materialSettings,
  materialSportsBaseball,
  materialTabletMac,
  materialVisibility,
  materialVisibilityOff,
} as const;

export type IconName = keyof typeof SVG_ICONS;
