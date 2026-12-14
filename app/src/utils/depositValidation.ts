import { DepositContext } from "../http/protocol";

/**
 * Validates deposit amount against all configured limits including first-time deposit limits.
 * This utility consolidates validation logic used across different components.
 *
 * @param amount The deposit amount to validate
 * @param context The deposit context containing limits and first-time deposit information
 * @returns Object containing validation result and error message
 */
export function validateDepositAmountWithFirstTimeLimit(amount: string | undefined, context?: DepositContext): { valid: boolean; errorMessage?: string } {
  if (!amount || amount === "") {
    return { valid: false, errorMessage: "Amount is required" };
  }

  const amountNumber = Number(amount);
  if (isNaN(amountNumber) || amountNumber <= 0) {
    return { valid: false, errorMessage: "Amount must be a positive number" };
  }

  if (!context) {
    return { valid: true };
  }

  // Check minimum deposit limit
  if (context.minDeposit != null && amountNumber < context.minDeposit) {
    return {
      valid: false,
      errorMessage: `Amount is less than minimum deposit limit: ${context.minDeposit}`,
    };
  }

  // Check maximum deposit limit
  if (context.maxDeposit && amountNumber > context.maxDeposit) {
    return {
      valid: false,
      errorMessage: `Amount is greater than maximum deposit limit: ${context.maxDeposit}`,
    };
  }

  // Check first-time deposit limit
  if (context.isFirstTimeDeposit && context.firstTimeDepositLimit && amountNumber < context.firstTimeDepositLimit) {
    return {
      valid: false,
      errorMessage: `First-time deposit amount is below minimum limit: ${context.firstTimeDepositLimit}`,
    };
  }

  return { valid: true };
}

/**
 * Simple boolean validation for deposit amount.
 * Used in reducers and other places where only a boolean result is needed.
 *
 * @param amount The deposit amount to validate
 * @param context The deposit context containing limits
 * @returns True if amount is valid, false otherwise
 */
export function isDepositAmountValid(amount?: string, context?: DepositContext): boolean {
  const validation = validateDepositAmountWithFirstTimeLimit(amount, context);
  return validation.valid;
}
