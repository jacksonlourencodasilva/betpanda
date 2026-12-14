import { useEffect } from "react";
import { useHistory } from "react-router";
import { getContainer } from "../ioc/IOCSetup";
import { UserService } from "../user/UserService";
import { FullPageLoading } from "./FullPageLoading";

const RESET_PASSWORD_LINK = `/?type=recover&modal=user`;

const GlifeResetPassword = () => {
  const history = useHistory();
  const userService: UserService = getContainer().getUserService();

  useEffect(() => {
    const logoutAndRedirect = async () => {
      await userService.logout();
      history.push(RESET_PASSWORD_LINK);
    };

    logoutAndRedirect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <FullPageLoading />;
};

export default GlifeResetPassword;
