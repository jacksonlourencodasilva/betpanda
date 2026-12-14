import { useMemo, useCallback } from "react";
import { useSelector } from "react-redux";
import { useHistory } from "react-router-dom";
import { AppState } from "../../RootReducer";
import { KycStatus, KycFunctionType } from "../../http/protocol";
import { PATH } from "../../onboardingpage/modalview/UserModalController";
import { setModalPath } from "../../onboardingpage/modalview/utils";
import { isKycFunctionRequired } from "./kycUtils";

/**
 * Result object returned by useIsKycRequired hook.
 */
export interface UseKycRequiredResult {
  /**
   * Whether the KYC function is required for the current user.
   */
  isRequired: boolean;

  /**
   * Function to open the KYC modal.
   */
  openKycModal: () => void;
}

/**
 * Hook to check if a specific KYC function is required for the current user
 * and provides a function to open the KYC modal.
 *
 * This hook evaluates KYC requirements by checking both the user's KYC status and
 * whether the specified function exists in their kycFunctions array.
 *
 * **Evaluation Flow:**
 * 1. If user's kycStatus is VERIFIED → returns false (already verified, no need to verify again)
 * 2. If user has no kycFunctions (undefined or empty array) → returns false (no KYC required)
 * 3. If user's kycStatus is NOT_STARTED, AND either:
 *  kycFunctions contains KycFunctionType.ALL OR the specified function exists in kycFunctions → returns true (KYC required)
 * 4. Otherwise → returns false (for PENDING, REVIEW_NEEDED, REJECTED statuses, or if function not in array)
 *
 * Notes:
 * - KycFunctionType.ALL acts as a wildcard that matches all KYC functions.
 * - Statuses other than VERIFIED and NOT_STARTED (PENDING, REVIEW_NEEDED, REJECTED)
 * are handled separately and are not checked by this hook.
 *
 * @param kycFunction - The KYC function to check (e.g., KycFunctionType.WITHDRAW, KycFunctionType.DEPOSIT)
 * @param options - Optional behavior flags
 *  - includeRejected: if true, treat REJECTED as required as well (default: false)
 * @returns Object with isRequired boolean and openKycModal function
 *
 * @example
 * ```tsx
 * const { isRequired, openKycModal } = useIsKycRequired(KycFunctionType.WITHDRAW);
 * if (isRequired) {
 *   return <button onClick={openKycModal}>Verify KYC</button>;
 * }
 * ```
 */
export const useIsKycRequired = (kycFunction: KycFunctionType): UseKycRequiredResult => {
  const history = useHistory();
  const userKycFunctions = useSelector((state: AppState) => state.user?.user?.kycFunctions);
  const userKycStatus = useSelector((state: AppState) => state.user?.user?.kycStatus);
  const isKycFunctionRequiredResult = isKycFunctionRequired(kycFunction, userKycFunctions ?? null);
  const userIsVerified = userKycStatus === KycStatus.VERIFIED;
  const userHasKycFunctions = userKycFunctions && userKycFunctions.length > 0;
  const userHasNotStartedKycVerification = userKycStatus === KycStatus.NOT_STARTED;

  const isRequired = useMemo(() => {
    if (userIsVerified || !userHasKycFunctions) {
      return false;
    }

    // For other statuses (PENDING, REVIEW_NEEDED, REJECTED) or if function not in array, return false
    // These statuses are handled separately and not checked here
    return userHasNotStartedKycVerification && isKycFunctionRequiredResult;
  }, [isKycFunctionRequiredResult, userHasNotStartedKycVerification, userIsVerified, userHasKycFunctions]);

  const openKycModal = useCallback(() => {
    setModalPath({ path: { type: PATH.KYC, modal: PATH.MODAL_TYPE }, history });
  }, [history]);

  return { isRequired, openKycModal };
};
