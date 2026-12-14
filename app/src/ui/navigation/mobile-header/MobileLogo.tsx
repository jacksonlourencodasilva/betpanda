import { NavLink } from "react-router-dom";
import { GlobalPayload } from "../../../contenful/types";
import { toggleShowSportsbook } from "../../../navigation/NavigationActions";
import { useAppDispatch } from "../../../RootReducer";
import { BrandLogo } from "../BrandLogo";

/** The brand logo, mobile variant preferred, linking home; leaving through it also closes the embedded sportsbook. */
export function MobileLogo({ global }: { global?: GlobalPayload }): JSX.Element {
  const dispatch = useAppDispatch();

  return (
    <NavLink
      onClick={() => dispatch(toggleShowSportsbook(false))}
      className={"linkCss"}
      exact={true}
      to="/"
      data-testid="mobile-header-logo-link"
    >
      {global && (
        <BrandLogo
          global={global}
          showMobileLogo
        />
      )}
    </NavLink>
  );
}
