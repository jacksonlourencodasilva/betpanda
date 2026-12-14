import React, { createContext, useContext, useEffect, useMemo, useState, ReactNode } from "react";
import { getContainer } from "../../ioc/IOCSetup";
import { useAppSelector } from "../../RootReducer";
import { IS_DEV_ENV } from "../../utils/utils";
import { BooleanFlag, VariantFlag } from "./FeatureFlags";
import { FlagIdentity, resolveFlagIdentity, setFlagIdentity } from "./flagIdentity";
import { DEV_FLAGS, evaluateAllFlags, FlagValues, FLIPT_FLAG_DEFAULTS, FLIPT_FLAGS, VARIANT_FLAG_DEFAULTS } from "./FliptFlagConfig";
import { FliptService } from "./FliptService";

export { FeatureFlags } from "./FeatureFlags";
export type { BooleanFlag, VariantFlag } from "./FeatureFlags";
export type { FlagValues } from "./FliptFlagConfig";

// How often the provider asks Flipt to refresh its snapshot. refresh() is ETag-based, so unchanged
// polls are cheap 304s; consumers re-render only when an evaluated value actually changes.
export const REFRESH_INTERVAL_MS = 60000;

// How long consumers waiting on useFeatureFlagsSettled are held while the first snapshot loads. Flipt's
// init request has no timeout of its own, so a stalled endpoint would otherwise hold them indefinitely;
// past this they proceed on the defaults, and a snapshot that lands later still swaps live values in.
export const SETTLE_TIMEOUT_MS = 3000;

// Per-flag defaults served before the Flipt snapshot settles or when Flipt is unreachable. Read from
// the imported registry bindings so a flag defaults on by its descriptor; attachments start empty.
function seedValues(): FlagValues {
  return {
    booleans: { ...FLIPT_FLAG_DEFAULTS },
    variants: { ...VARIANT_FLAG_DEFAULTS },
    variantAttachments: {},
  };
}

function sameValues(left: FlagValues, right: FlagValues): boolean {
  for (const key of FLIPT_FLAGS) {
    if (left.booleans[key] !== right.booleans[key]) {
      return false;
    }
  }
  const variantKeys = new Set([...Object.keys(left.variants), ...Object.keys(right.variants)]);
  for (const key of variantKeys) {
    if (left.variants[key] !== right.variants[key] || left.variantAttachments[key] !== right.variantAttachments[key]) {
      return false;
    }
  }
  return true;
}

const FeatureFlagContext = createContext<FlagValues>(seedValues());

// Whether the served values were evaluated for the identity the tree currently sees. Kept apart from the
// values so their consumers do not re-render on a settle that changes nothing.
const FeatureFlagSettledContext = createContext<boolean>(true);

export { FeatureFlagContext };

export const FeatureFlagProvider: React.FC<{ children: ReactNode; service?: FliptService }> = ({ children, service }) => {
  const [flags, setFlags] = useState<readonly string[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [fliptValues, setFliptValues] = useState<FlagValues>(seedValues);
  const [settledIdentity, setSettledIdentity] = useState<FlagIdentity | null>(null);

  // The player Flipt buckets and targets against. Recomputed only when the logged-in id or level changes
  // so a login/logout or a refreshed level re-evaluates, while an unrelated user-slice update does not
  // churn the effect.
  const userUid = useAppSelector((state) => state.user.user?.userUid);
  const vipLevel = useAppSelector((state) => state.user.user?.currentLevel);
  const identity = useMemo<FlagIdentity>(() => resolveFlagIdentity(userUid, vipLevel), [userUid, vipLevel]);

  // Resolve the configured Flipt service once (explicit prop wins, else the wired singleton) and let its
  // presence pick the path: a dev opts into real local flags simply by configuring FLIPT_URL/ENVIRONMENT
  // so getFliptService() is non-null; with none configured the mocked all-on dev default is preserved.
  // Production always evaluates for real regardless of whether a service resolves here.
  const fliptService = useMemo<FliptService | null>(() => service ?? getContainer().getFeatureFlagsService().getFliptService(), [service]);
  const useRealFlipt = !IS_DEV_ENV || !!fliptService;

  // Keep the imperative singleton's holder aligned with the identity the React tree currently sees, so a
  // non-React caller (FeatureFlagsService) evaluates against the same entity without Redux access.
  useEffect(() => {
    setFlagIdentity(identity);
  }, [identity]);

  useEffect(() => {
    if (!useRealFlipt) {
      // Mocked dev path: use localStorage if available, otherwise the all-on DEV_FLAGS set.
      const storedFlags = localStorage.getItem("featureFlags");

      if (storedFlags) {
        try {
          const parsedFlags = JSON.parse(storedFlags);
          setFlags(Array.isArray(parsedFlags) ? parsedFlags : DEV_FLAGS);
        } catch {
          setFlags(DEV_FLAGS);
        }
      } else {
        setFlags(DEV_FLAGS);
      }
    }
    setIsLoaded(true);
  }, [useRealFlipt]);

  useEffect(() => {
    if (!useRealFlipt || !fliptService) {
      return;
    }

    let active = true;
    const applyEvaluations = () => {
      if (!active) {
        return;
      }
      const next = evaluateAllFlags(fliptService, identity);
      setFliptValues((previous) => (sameValues(previous, next) ? previous : next));
      setSettledIdentity(identity);
    };
    const pollSnapshot = async () => {
      // setInterval discards the returned promise, so a rejection here would surface as an unhandled
      // rejection. refresh() already keeps the current snapshot on error; treat an unexpected throw
      // the same way and let the next tick retry.
      try {
        if (await fliptService.refresh()) {
          applyEvaluations();
        }
      } catch {
        // swallowed — keep the current snapshot until the next poll
      }
    };
    const settleInitialSnapshot = async () => {
      // Fire-and-forget like the poll below, so guard the same way: a rejected whenReady() must not
      // surface as an unhandled rejection. applyEvaluations is already active-guarded.
      try {
        await fliptService.whenReady();
        applyEvaluations();
      } catch {
        // swallowed — the poll re-attempts readiness on its cadence
      }
    };
    settleInitialSnapshot();
    const settleTimeout = setTimeout(() => {
      if (active) {
        setSettledIdentity(identity);
      }
    }, SETTLE_TIMEOUT_MS);
    const timer = setInterval(pollSnapshot, REFRESH_INTERVAL_MS);
    return () => {
      active = false;
      clearTimeout(settleTimeout);
      clearInterval(timer);
    };
    // identity re-runs the effect on login/logout: it tears down the poll and re-evaluates against the
    // current snapshot with the new entityId, so a value that differs by bucket surfaces without a reload.
  }, [useRealFlipt, fliptService, identity]);

  const contextValue = useMemo<FlagValues>(() => {
    // No isLoaded gate for the real-Flipt path: fliptValues is seeded from the per-flag defaults at
    // first render, so gating would only flash a default-on flag off before the snapshot settles.
    if (useRealFlipt) {
      return fliptValues;
    }
    // The dev path reads booleans from the localStorage/DEV_FLAGS set (populated by the mount effect —
    // gate until it has run). Variants take no dev override: they serve their default variant.
    const booleans: Record<string, boolean> = {};
    for (const key of FLIPT_FLAGS) {
      booleans[key] = isLoaded ? flags.includes(key) : false;
    }
    return { booleans, variants: { ...VARIANT_FLAG_DEFAULTS }, variantAttachments: {} };
  }, [useRealFlipt, isLoaded, flags, fliptValues]);

  // With no Flipt service on the real path nothing will ever be evaluated, so the defaults are final.
  const settled = useRealFlipt ? !fliptService || settledIdentity === identity : isLoaded;

  return (
    <FeatureFlagContext.Provider value={contextValue}>
      <FeatureFlagSettledContext.Provider value={settled}>{children}</FeatureFlagSettledContext.Provider>
    </FeatureFlagContext.Provider>
  );
};

/**
 * True once flag values have been evaluated for the current player. Until then a flag serves its default,
 * and after login it still holds the anonymous visitor's value; a consumer whose first render has side
 * effects (a game launch) waits on this rather than acting on a value that is about to change.
 */
export function useFeatureFlagsSettled(): boolean {
  return useContext(FeatureFlagSettledContext);
}

export function useFeatureFlag(flag: BooleanFlag): boolean;
export function useFeatureFlag(flags: BooleanFlag[]): boolean[];
export function useFeatureFlag(flag: BooleanFlag | BooleanFlag[]): boolean | boolean[] {
  const { booleans } = useContext(FeatureFlagContext);
  const read = (entry: BooleanFlag): boolean => booleans[entry.key] ?? entry.defaultValue;

  if (Array.isArray(flag)) {
    return flag.map(read);
  }

  return read(flag);
}

/** Returns the live variant key; serves the flag's default variant until Flipt has settled or when it is unreachable. */
export function useFeatureVariant(flag: VariantFlag): string {
  return useContext(FeatureFlagContext).variants[flag.key] ?? flag.defaultVariant;
}

/** Returns the matched variant's attachment payload, or undefined whenever the code default variant is served. */
export function useFeatureVariantAttachment(flag: VariantFlag): string | undefined {
  return useContext(FeatureFlagContext).variantAttachments[flag.key];
}
