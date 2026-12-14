import React, { useEffect, useState, useCallback } from "react";
import "./sso.scss";
import Text from "../core/ui/atoms/Text/Text";
import { t } from "../i18n";
import { IdpLoginParameters, LoginType } from "../http/protocol";
import { getContainer } from "../ioc/IOCSetup";
import { useSsoPopup } from "./useSsoPopup";
import SsoListItem from "./SsoListItem";

interface SsoListProps {
  fetchSso?: () => Promise<IdpLoginParameters[]>;
}
export type NavigateToSsoCallback = (event: React.MouseEvent<HTMLButtonElement>, loginType: LoginType, path?: string) => void;

export default function SsoList({ fetchSso }: SsoListProps) {
  const [items, setItems] = useState<IdpLoginParameters[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const openSsoPopup = useSsoPopup();

  const navigateToSso: NavigateToSsoCallback = useCallback(
    (event, loginType, path) => {
      event.preventDefault();
      event.stopPropagation();
      if (!path) {
        return;
      }

      openSsoPopup(path);
    },
    [openSsoPopup],
  );

  // Memoize default fetch function to prevent unnecessary effect re-runs.
  // IOCSetup is statically imported (it's loaded eagerly at app bootstrap), so a
  // dynamic import here gives no code-splitting benefit and trips Rollup's
  // "dynamic import will not move module into another chunk" build warning.
  const defaultFetchSso = useCallback(() => getContainer().getUserService().listSso(), []);

  useEffect(() => {
    // Use provided fetchSso function or fallback to default service
    // NS-1723: Cache SSO provider list to avoid redundant fetches
    const fetchFn = fetchSso ?? defaultFetchSso;
    let cancelled = false;

    fetchFn()
      .then((res) => {
        if (!cancelled) {
          setItems(res);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.toString());
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [fetchSso, defaultFetchSso]);

  if (loading) {
    return null;
  }

  if (error) {
    // Error loading SSO providers - return null to avoid cluttering UI
    return null;
  }

  // Telegram needs its own widget rather than a plain button, and an item with
  // no login type has nothing to navigate to, so neither is rendered. Filtering
  // above the guard rather than inside the render keeps the empty case from
  // showing a divider over nothing.
  const renderableItems = items.filter((item) => item.loginType && item.loginType !== LoginType.TELEGRAM);

  if (renderableItems.length === 0) {
    return null;
  }

  return (
    <div className="sso-list">
      <Text
        size="s"
        as="div"
        className="sso-list__divider"
      >
        {t("forms.sso.continue-with", undefined, "Or continue with")}
      </Text>
      <ul className="sso-list-container">
        {renderableItems.map((item, index) => (
          <SsoListItem
            key={index}
            item={item}
            navigateToSso={navigateToSso}
          />
        ))}
      </ul>
    </div>
  );
}
