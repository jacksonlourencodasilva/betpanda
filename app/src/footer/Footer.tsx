import React, { useEffect } from "react";
import { useHistory } from "react-router-dom";
import { fetchAndParseContent } from "../contenful/ContentfulActions";
import { ContentModelName } from "../contenful/types";
import { LoginStatus } from "../http/Types";
import { getContainer } from "../ioc/IOCSetup";
import { useAppDispatch, useAppSelector } from "../RootReducer";
import { Spinner } from "../ui/Spinner";
import FooterComponent from "./FooterComponent";

export const Footer = (): React.ReactElement => {
  const dispatch = useAppDispatch();
  const history = useHistory();

  const isFetching = useAppSelector((state) => state.contentful.isFetchingMultiple);
  const error = useAppSelector((state) => state.contentful.error);
  const footer = useAppSelector((state) => state.contentful.footer);
  const windowSize = useAppSelector((state) => state.settings.windowSize);
  const loggedIn = useAppSelector((state) => LoginStatus.LOGGED_IN === state.user.status);
  const position = useAppSelector((state) => state.settings.settings?.menu?.settings?.position);
  const appContext = useAppSelector((state) => state.settings.appContext);

  // The active locale is IOC-owned, not redux state, so it is read outside the selectors.
  const localeCode = getContainer().getSettingsService().getActiveLocale().code;

  useEffect(() => {
    if (!isFetching && error === undefined && footer === undefined) {
      dispatch(fetchAndParseContent(ContentModelName.FOOTER, localeCode));
    }
  }, [isFetching, error, footer, localeCode, dispatch]);

  const handleClick = (nameId: string): void => {
    history.push(`/info/${nameId}`);
  };

  return (
    <React.Fragment>
      {isFetching ? (
        <Spinner />
      ) : footer ? (
        <FooterComponent
          appContext={appContext}
          position={position}
          loggedIn={loggedIn}
          windowSize={windowSize}
          onClick={handleClick}
          footer={footer}
        />
      ) : null}
    </React.Fragment>
  );
};

export default Footer;
