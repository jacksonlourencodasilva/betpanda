import { useEffect, useRef } from "react";
import { FeatureFlags, useFeatureFlag } from "../core/feature-flags/FeatureFlagContext";
import { getContainer } from "../ioc/IOCSetup";

const RECONNECT_DELAY_MS = 5_000;

/**
 * Keeps a rewards SSE stream open for the lifetime of the caller and runs onChanged whenever the
 * backend signals the list changed. The stream is the fast path; the page keeps its poll as a
 * fallback for when the stream is unavailable or switched off by its flag. Reconnects after a drop
 * until the caller unmounts or the flag turns off.
 */
export const useRewardStream = (onChanged: () => void) => {
  const onChangedRef = useRef(onChanged);
  onChangedRef.current = onChanged;
  const isEnabled = useFeatureFlag(FeatureFlags.REWARDS_LIVE_STREAM);

  useEffect(() => {
    if (!isEnabled) {
      return;
    }
    const controller = new AbortController();
    let stopped = false;
    let reconnectTimer: ReturnType<typeof setTimeout>;

    const connect = () => {
      getContainer()
        .getUserRewardService()
        .streamRewards(() => onChangedRef.current(), controller.signal)
        .catch(() => {
          // A dropped or rejected stream is expected (network blips, backend restarts); the poll
          // covers the gap and the timer below reconnects.
        })
        .finally(() => {
          if (!stopped) {
            reconnectTimer = setTimeout(connect, RECONNECT_DELAY_MS);
          }
        });
    };
    connect();

    return () => {
      stopped = true;
      clearTimeout(reconnectTimer);
      controller.abort();
    };
  }, [isEnabled]);
};
