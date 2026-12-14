import { KycFunctionType, KycStatus } from "../../http/protocol";

/**
 * Checks whether a specific KYC function is present in the list of required KYC functions.
 *
 * Returns `true` if:
 * - The specified `kycFunction` is explicitly present in the `kycFunctions` array, OR
 * - The `kycFunctions` array contains `KycFunctionType.ALL` (which acts as a wildcard for all functions)
 *
 * @param kycFunction - The specific KYC function to check (e.g., WITHDRAW, DEPOSIT, PLAY, REGISTRATION).
 *   This represents the action or feature that requires KYC verification.
 * @param kycFunctions - Array of KYC functions that are required, or `null`. If this array contains
 *   `KycFunctionType.ALL`, it acts as a wildcard that matches all KYC functions.
 *
 * @returns `true` if the KYC function is present in the required list (either explicitly or via ALL wildcard),
 *   `false` otherwise. Returns `false` if `kycFunctions` is `null`, undefined, or an empty array.
 *
 * @example
 * ```typescript
 * // Function explicitly in the list
 * isKycFunctionRequired(
 *   KycFunctionType.WITHDRAW,
 *   [KycFunctionType.WITHDRAW, KycFunctionType.DEPOSIT]
 * ); // returns true
 *
 * // Function not in the list
 * isKycFunctionRequired(
 *   KycFunctionType.PLAY,
 *   [KycFunctionType.WITHDRAW, KycFunctionType.DEPOSIT]
 * ); // returns false
 *
 * // ALL wildcard matches any function
 * isKycFunctionRequired(
 *   KycFunctionType.PLAY,
 *   [KycFunctionType.ALL]
 * ); // returns true
 *
 * // Returns false when kycFunctions is null
 * isKycFunctionRequired(
 *   KycFunctionType.WITHDRAW,
 *   null
 * ); // returns false
 *
 * // Returns false when kycFunctions is empty
 * isKycFunctionRequired(
 *   KycFunctionType.WITHDRAW,
 *   []
 * ); // returns false
 * ```
 */
export function isKycFunctionRequired(kycFunction: KycFunctionType, kycFunctions: KycFunctionType[] | null): boolean {
  if (!kycFunction || !kycFunctions || kycFunctions.length === 0) {
    return false;
  }
  return kycFunctions.includes(kycFunction) || kycFunctions.includes(KycFunctionType.ALL);
}

/**
 * Whether a registration-level KYC gate is still blocking the account.
 *
 * The single source of truth for the gate every authenticated entry point must apply before it
 * commits a LOGGED_IN session — interactive login and the boot-time session restore alike. Keeping
 * it here, rather than inline at each call site, is what stops a new auth path from silently
 * skipping the gate.
 */
export function isRegistrationKycPending(kycFunctions: KycFunctionType[] | null | undefined, kycStatus: KycStatus | undefined): boolean {
  return isKycFunctionRequired(KycFunctionType.REGISTRATION, kycFunctions ?? null) && (kycStatus === KycStatus.NOT_STARTED || kycStatus === KycStatus.REJECTED);
}
