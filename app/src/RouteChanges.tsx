import { useEffect } from "react";
import { useDispatch } from "react-redux";
import { RouteComponentProps, withRouter } from "react-router";
import { addPath } from "./navigation/NavigationActions";
import { usePrevious } from "./user/ui/utils";

const RouteChanges = (props: RouteComponentProps<Record<string, never>>) => {
  const dispatch = useDispatch();
  const pathname = props.location.pathname;
  const prevPathname = usePrevious(pathname);
  const shouldSkipAdd = (pathname: string) => {
    if (!pathname) {
      return true;
    } else if (pathname.indexOf("/playnow") != -1) {
      return true;
    } else if (pathname.indexOf("resetpassword") != -1) {
      return true;
    } else if (pathname.indexOf("/playnow/recover") != -1) {
      return true;
    } else if (pathname.indexOf("verifyemail") != -1) {
      return true;
    } else {
      return false;
    }
  };
  useEffect(() => {
    if (shouldSkipAdd(pathname)) {
      return;
    }

    if (pathname && pathname != prevPathname) {
      dispatch(addPath(pathname));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, prevPathname]);
  return false;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default withRouter(RouteChanges as any);
