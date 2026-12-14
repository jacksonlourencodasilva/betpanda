import { useAppSelector } from "../../../RootReducer";
import DesktopTopMenu from "../DesktopTopMenu";
import MobileHeader from "../MobileHeader";

/** The site header every menu layout renders: the mobile header on mobile, the desktop one otherwise. */
export function SiteHeader(): JSX.Element {
  const isMobile = useAppSelector((state) => state.settings.mobile);
  return isMobile ? <MobileHeader /> : <DesktopTopMenu />;
}
