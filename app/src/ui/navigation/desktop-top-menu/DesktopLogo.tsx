import { NavLink } from "react-router-dom";
import { GlobalPayload } from "../../../contenful/types";
import { toggleShowPoker, toggleShowSportsbook } from "../../../navigation/NavigationActions";
import { useAppDispatch } from "../../../RootReducer";
import { BrandLogo } from "../BrandLogo";

/** The brand logo linking home; leaving through it also closes the embedded sportsbook and poker. */
export function DesktopLogo({ global }: { global: GlobalPayload }): JSX.Element {
  const dispatch = useAppDispatch();

  function closeEmbeddedProducts(): void {
    dispatch(toggleShowSportsbook(false));
    dispatch(toggleShowPoker(false));
  }

  return (
    <div className={"desktop-logo-container"}>
      <NavLink
        onClick={closeEmbeddedProducts}
        className={"linkCss"}
        exact={true}
        to="/"
        data-testid="header-logo-link"
      >
        <BrandLogo global={global} />
      </NavLink>
    </div>
  );
}
