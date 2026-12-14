import { useEffect } from "react";
import { ProgressBar } from "react-bootstrap";
import { useDispatch, useSelector } from "react-redux";
import { useHistory } from "react-router";
import { AnyAction } from "redux";
import { ThunkDispatch } from "redux-thunk";
import { t } from "../../../../i18n";
import { AppState } from "../../../../RootReducer";
import { getLoggedIn } from "../../../../selectors/user-selectors";
import { fetchUserLevelView } from "../../../../user/UserActions";
import { ChevronButton } from "../../Submenu";
import { UserLevelIcon } from "../../../../userLevel/UserLevelIcon";

export default function UserLevelComponent() {
  const dispatch = useDispatch<ThunkDispatch<AppState, unknown, AnyAction>>();
  const userLevel = useSelector((app: AppState) => app.user.userLevelView);
  const loggedIn = useSelector(getLoggedIn);
  const history = useHistory();

  useEffect(() => {
    if (loggedIn && userLevel && Object.keys(userLevel).length === 0) {
      dispatch(fetchUserLevelView());
    }
  }, [loggedIn, userLevel, dispatch]);

  const navigateToUserLevel = () => {
    history.push("/account/vip-level");
  };

  const currentLevel: number | undefined = userLevel && userLevel.currentLevel;
  const nextLevelPercentage: number | undefined = userLevel && userLevel.nextLevelProgressionPercentage;

  return (
    <div className={`menu-component menu-component-fixed user-level`}>
      <div
        className="user-level-container"
        onClick={() => navigateToUserLevel()}
      >
        <div className="current-level">
          {currentLevel != null && (
            <UserLevelIcon
              currentLevel={currentLevel}
              wrapperClassName="level-icon"
            />
          )}
          <div className="level-text">
            <span className="title curent-level-vip">{t("userLevel.vipLevel")}</span>
            <span className="title curent-level-title"> {t(`userLevel.name.${userLevel && userLevel.currentLevelName}`)}</span>
          </div>
          <div className="chevron-button">
            <ChevronButton isExpanded={false} />
          </div>
        </div>
        <div>
          <ProgressBar
            now={nextLevelPercentage}
            style={{ borderRadius: "5px" }}
          />
        </div>
      </div>
    </div>
  );
}
