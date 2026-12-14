import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { KycStatus } from "../http/protocol";
import { AppState } from "../RootReducer";
import { setMetamapStatus as setMetamapStatus } from "../user/UserActions";
import "./styles/MetamapComponent.scss";
import { usePrevious } from "../user/ui/utils";

export const MetamapComponent = (props: { clicked?: boolean; exited?: () => void }) => {
  const settings = useSelector((app: AppState) => app.settings.settings);
  const user = useSelector((app: AppState) => app.user);
  const kycRequired = !!(user.metamapStatus == KycStatus.NOT_STARTED && user?.user?.kycVerified == false);
  const metamapEnabled = settings?.matiEnabled ?? false;

  const dispatch = useDispatch();

  const [verifyInProgressModalShow, setVerifyInProgressModalShow] = useState(false);
  const findMetamapButton = () => document.querySelector<HTMLButtonElement>(".metamap-container #mati-button");
  const handleAutomaticClick = () => {
    setVerifyInProgressModalShow(!verifyInProgressModalShow);
    // Find Metamap button that is a child to the container. We can't search globally in the document as we have multiple Metamap components.
    findMetamapButton()?.click();
  };
  const prevClicked = usePrevious(props.clicked);

  useEffect(() => {
    if (props.clicked && !prevClicked) {
      handleAutomaticClick();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.clicked, prevClicked]);

  useEffect(() => {
    const finishListener = () => {
      dispatch(setMetamapStatus(KycStatus.PENDING));
    };
    const exitListener = () => {
      dispatch(setMetamapStatus(KycStatus.NOT_STARTED));
      props.exited?.();
    };
    const button = findMetamapButton();
    if (button) {
      button.addEventListener("metamap:userFinishedSdk", finishListener);
      button.addEventListener("metamap:exitedSdk", exitListener);
    }
    return () => {
      if (button) {
        button.removeEventListener("metamap:userFinishedSdk", finishListener);
        button.removeEventListener("metamap:exitedSdk", exitListener);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch]);

  if (!settings?.matiClientId || !metamapEnabled || !kycRequired || !user.user?.userUid) {
    return <></>;
  }

  let clientId = settings?.matiClientId;
  let flowId;
  if (clientId && clientId.indexOf(":") != -1) {
    const parts = clientId.split(":");
    if (parts.length == 2) {
      clientId = parts[0];
      flowId = parts[1];
    }
  }
  const userUid = user.user?.userUid;

  const metadata = JSON.stringify({
    user_id: userUid,
  });
  if (flowId) {
    return (
      <div
        id={"metamap-container"}
        className={"metamap-container"}
      >
        <span
          dangerouslySetInnerHTML={{
            __html: `
                    <metamap-button
                        id="mati-button"
                        clientId="${clientId}"
                        flowId="${flowId}"
                        metadata='${metadata}'
                    ></metamap-button>
                `,
          }}
        />
      </div>
    );
  }
  return (
    <div
      id={"metamap-container"}
      className={"metamap-container"}
    >
      <span
        dangerouslySetInnerHTML={{
          __html: `
                    <metamap-button
                        id="mati-button"
                        clientId="${clientId}"
                        metadata='${metadata}'
                    ></metamap-button>
                `,
        }}
      />
    </div>
  );
};

const MetamapComponentWrapper = (props: { clicked?: boolean; exited?: () => void }) => {
  const settings = useSelector((app: AppState) => app.settings.settings);
  const [scriptLoaded, setScriptLoaded] = useState(false);
  const loadScript = () => {
    const id = "metamap";
    if (!scriptLoaded && document.getElementById(id)) {
      setScriptLoaded(true);
    } else if (!scriptLoaded) {
      const script = document.createElement("script");
      script.async = true;
      script.type = "text/javascript";
      const buildTimeUrl = import.meta.env.NANO_PLAYER_FRONTEND_METAMAP_SCRIPT_URL;
      script.src = buildTimeUrl || window.GLOBAL_METAMAP_SCRIPT_URL || "https://web-button.getmati.com/button.js";
      script.id = id;
      script.addEventListener("load", () => {
        setScriptLoaded(true);
      });
      document.head.appendChild(script);
    }
  };

  useEffect(() => {
    if (settings?.matiEnabled && !scriptLoaded) {
      loadScript();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings?.matiEnabled, scriptLoaded]);

  return <>{scriptLoaded && <MetamapComponent {...props} />}</>;
};

export default MetamapComponentWrapper;
