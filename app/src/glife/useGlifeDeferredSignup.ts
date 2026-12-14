import { useState } from "react";
import { useDispatch } from "react-redux";
import { getContainer } from "../ioc/IOCSetup";
import { showCashier } from "../payments/DepositActions";
import { CashierSection } from "../payments/PaymentsReducer";
import { loginResponse, fetchUserInfo } from "../user/UserActions";

import { getDeviceId } from "../utils/utils";

export enum GLIFE_SIGNUP_STATUS {
  SUCCESS = "success",
  ERROR = "error",
  LOADING = "loading",
  NOT_INITIALIZED = "not_initialized",
}

interface HandleTopupProps {
  onSuccess?: () => void;
  onError?: () => void;
}

export function useGlifeDeferredSignup() {
  const userService = getContainer().getUserService();
  const dispatch = useDispatch();
  const [signupStatus, setSignupStatus] = useState<GLIFE_SIGNUP_STATUS>(GLIFE_SIGNUP_STATUS.NOT_INITIALIZED);

  const handleTopup = async ({ onSuccess, onError }: HandleTopupProps) => {
    setSignupStatus(GLIFE_SIGNUP_STATUS.LOADING);

    try {
      const deviceId = await getDeviceId();
      const userInfo = await userService.createDeferredSignup(deviceId);
      dispatch(loginResponse(userInfo));
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await dispatch(fetchUserInfo(true) as any);
      setSignupStatus(GLIFE_SIGNUP_STATUS.SUCCESS);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      dispatch(showCashier(true, CashierSection.DEPOSIT) as any);
      onSuccess?.();
    } catch (error) {
      setSignupStatus(GLIFE_SIGNUP_STATUS.ERROR);
      onError?.();
    }
  };

  return {
    signupStatus,
    handleTopup,
  };
}
