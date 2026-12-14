import { useEffect, useState } from "react";
import { PasswordPolicyDescriptor } from "../../http/protocol";
import { getContainer } from "../../ioc/IOCSetup";

/**
 * Fetches the server-owned password policy once on mount.
 *
 * Stays undefined until the fetch resolves, and also when the IOC container is
 * not yet wired (bootstrap / tests) — callers must supply their own defaults
 * rather than assume a descriptor is present.
 *
 * @returns The password policy descriptor, or undefined before it loads.
 *
 * @example
 * ```tsx
 * const policy = usePasswordPolicy();
 * const minLength = policy?.minLength ?? DEFAULT_PASSWORD_MIN_LENGTH;
 * ```
 */
export const usePasswordPolicy = (): PasswordPolicyDescriptor | undefined => {
  const [descriptor, setDescriptor] = useState<PasswordPolicyDescriptor | undefined>();

  useEffect(() => {
    let active = true;
    try {
      getContainer()
        .getUserService()
        .getPasswordPolicy()
        .then((policy) => active && setDescriptor(policy))
        .catch(() => undefined);
    } catch {
      // Container not wired (bootstrap / tests) — callers fall back to defaults.
    }
    return () => {
      active = false;
    };
  }, []);

  return descriptor;
};
