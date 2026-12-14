import { hashEmail, hashPhone } from "./hash";

enum UserEventType {
  REGISTER = "REGISTER",
  REGISTER_INITIATED = "REGISTER_INITIATED",
  LOGIN = "LOGIN",
  DEPOSIT = "DEPOSIT",
  WITHDRAW_REQUESTED = "WITHDRAW_REQUESTED",
  WITHDRAW_APPROVED = "WITHDRAW_APPROVED",
}

// REGISTER_INITIATED fires before a user exists, so it carries no userUid.
// The identified events extend this base to keep userUid mandatory at their call sites.
export interface BaseUserEvent {
  type: UserEventType;
}
export interface UserEvent extends BaseUserEvent {
  userUid: string;
  emailSha256?: string;
  phoneSha256?: string;
}

export interface UserWithdrawEvent extends UserEvent {
  amount?: number;
  currency?: string;
  amountEur?: number;
  provider?: string;
  paymentUid?: string;
}

export interface UserDepositEvent extends UserWithdrawEvent {
  firstDeposit?: boolean;
}

const parseAmount = (amount?: string) => {
  if (!amount) {
    return 0;
  }
  try {
    return parseFloat(amount);
  } catch (e) {
    return 0;
  }
};

const postUserEvent = (evt: BaseUserEvent | UserEvent): void => {
  window.postMessage(evt, "*");
};

export const onUserRegistrationInitiated = () => {
  postUserEvent({ type: UserEventType.REGISTER_INITIATED });
};

const hashIdentifiers = async (email?: string, phoneNumber?: string) => {
  try {
    const [emailSha256, phoneSha256] = await Promise.all([hashEmail(email), hashPhone(phoneNumber)]);
    return { emailSha256, phoneSha256 };
  } catch (_e: unknown) {
    return { emailSha256: undefined, phoneSha256: undefined };
  }
};

export const onUserRegistered = async (userUid: string, email?: string, phoneNumber?: string) => {
  const { emailSha256, phoneSha256 } = await hashIdentifiers(email, phoneNumber);
  postUserEvent({
    type: UserEventType.REGISTER,
    userUid: userUid,
    emailSha256: emailSha256,
    phoneSha256: phoneSha256,
  });
};

export const onUserLogin = (userUid: string) => {
  postUserEvent({
    type: UserEventType.LOGIN,
    userUid: userUid,
  });
};
export const onUserDeposit = async (
  userUid: string,
  amount?: string,
  currency?: string,
  amountEur?: string,
  firstDeposit?: string,
  provider?: string,
  paymentUid?: string,
  email?: string,
  phoneNumber?: string,
) => {
  const { emailSha256, phoneSha256 } = await hashIdentifiers(email, phoneNumber);
  const depositEvent: UserDepositEvent = {
    type: UserEventType.DEPOSIT,
    userUid: userUid,
    amount: parseAmount(amount),
    currency: currency,
    amountEur: parseAmount(amountEur),
    firstDeposit: firstDeposit == "true",
    provider: provider,
    paymentUid: paymentUid,
    emailSha256: emailSha256,
    phoneSha256: phoneSha256,
  };
  postUserEvent(depositEvent);
};

export const onUserWithdrawRequested = (userUid: string, amount?: string, currency?: string, provider?: string, paymentUid?: string) => {
  const depositEvent: UserWithdrawEvent = {
    type: UserEventType.WITHDRAW_REQUESTED,
    userUid: userUid,
    amount: parseAmount(amount),
    currency: currency,
    provider: provider,
    paymentUid: paymentUid,
  };
  postUserEvent(depositEvent);
};
export const onUserWithdrawApproved = (userUid: string, amount?: string, currency?: string, amountEur?: string, provider?: string, paymentUid?: string) => {
  const depositEvent: UserWithdrawEvent = {
    type: UserEventType.WITHDRAW_APPROVED,
    userUid: userUid,
    amount: parseAmount(amount),
    currency: currency,
    amountEur: parseAmount(amountEur),
    provider: provider,
    paymentUid: paymentUid,
  };
  postUserEvent(depositEvent);
};
