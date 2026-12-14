import React, { useEffect, useRef, useState } from "react";
import { KycStatus } from "../http/protocol";
import { useAppDispatch, useAppSelector } from "../RootReducer";
import { fetchSettings } from "../settings/SettingsActions";
import MetamapComponent from "../ui/MetamapComponent";
import KycStatusBadge from "../core/ui/molecules/KycStatusBadge/KycStatusBadge";
import { t } from "../i18n";
import { usePrevious } from "../user/ui/utils";
import { fetchUserInfo, setMetamapStatus } from "../user/UserActions";

export const ProfileMetamapComponent = () => {
  const dispatch = useAppDispatch();
  const settings = useAppSelector((state) => state.settings.settings);
  const user = useAppSelector((state) => state.user.user);
  const metamapStatus = useAppSelector((state) => state.user.metamapStatus);

  const [clicked, setClicked] = useState(false);
  const didInit = useRef(false);

  useEffect(() => {
    if (user && user.kycStatus && user.kycStatus != KycStatus.NOT_STARTED) {
      dispatch(setMetamapStatus(user.kycStatus));
    }
  }, [user, dispatch]);

  // Mount-once kickoff: the ref guard keeps the fetches to a single run even
  // though settings is an honest dependency that changes after the initial render.
  useEffect(() => {
    if (didInit.current) {
      return;
    }
    didInit.current = true;

    if (settings == undefined) {
      dispatch(fetchSettings());
    }
    dispatch(fetchUserInfo());
  }, [dispatch, settings]);

  const handleClick = () => {
    setClicked((prev) => !prev);
  };

  const metamapExited = () => {
    setClicked(false);
  };

  const renderKycStatus = () => {
    if (user) {
      const hasKycFunctions = user?.kycFunctions && user?.kycFunctions.length > 0;

      switch (metamapStatus) {
        case KycStatus.NOT_STARTED:
          if (hasKycFunctions) {
            return <NotStarted handleClick={handleClick} />;
          }
          return null;
        case KycStatus.PENDING:
        case KycStatus.REVIEW_NEEDED:
          return <Pending />;
        case KycStatus.REJECTED:
          return <KycStatusBadge variant="rejected" />;
        case KycStatus.VERIFIED:
          return <KycStatusBadge variant="verified" />;
        default:
          return <NotStarted handleClick={handleClick} />;
      }
    } else {
      return <NotStarted handleClick={handleClick} />;
    }
  };

  return (
    <React.Fragment>
      {renderKycStatus()}
      <MetamapComponent
        clicked={clicked}
        exited={metamapExited}
      />
    </React.Fragment>
  );
};

export default ProfileMetamapComponent;

const NotStarted = (props: { handleClick: () => void }) => {
  return (
    <div className="not-started-button-container">
      <a
        href={"#"}
        className="btn btn-cta full-width"
        onClick={props.handleClick}
        data-testid="profile-kyc-start"
      >
        {t("metamap.button", undefined, "Verify account")}
      </a>
    </div>
  );
};

const Pending = () => {
  const dispatch = useAppDispatch();
  const kycStatus = useAppSelector((state) => state.user.user?.kycStatus);
  const prevKycStatus = usePrevious(kycStatus);
  useEffect(() => {
    const intervalId = setInterval(() => {
      dispatch(fetchUserInfo());
    }, 10000);

    return () => {
      clearInterval(intervalId);
    };
  }, [dispatch]);

  useEffect(() => {
    if (kycStatus && kycStatus != prevKycStatus && kycStatus != KycStatus.NOT_STARTED) {
      dispatch(setMetamapStatus(kycStatus));
    }
  }, [kycStatus, prevKycStatus, dispatch]);

  return <KycStatusBadge variant="pending" />;
};
