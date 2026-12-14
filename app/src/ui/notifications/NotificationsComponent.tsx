import { ChangeEvent, useEffect, useState } from "react";
import { ProfileSettingsRow } from "@/core/ui/molecules/ProfileSettingsRow/ProfileSettingsRow";
import { InputSwitch } from "../../core/ui/atoms/InputSwitch/InputSwitch";
import { getContainer } from "../../ioc/IOCSetup";
import { addToast } from "../../toasts/toasts";
import { t } from "../../i18n";
import "./styles/NotificationsComponent.scss";

const TOGGLE_ID = "notifications-toggle";
const HELP_ID = "notifications-help";
const PUBLIC_KEY_STORAGE_KEY = "notificationKey";
const SW_READY_TIMEOUT_MS = 5000;

type PushPermission = "denied" | "granted" | "prompt";

const isPushSupported = (): boolean => typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

// `navigator.serviceWorker.ready` never resolves if no SW is registered for the origin (notably
// in dev). Race it against a timeout so init and click handlers fail fast instead of hanging.
const swReadyOrTimeout = (): Promise<ServiceWorkerRegistration> =>
  Promise.race([
    navigator.serviceWorker.ready,
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error("serviceWorker.ready timed out")), SW_READY_TIMEOUT_MS)),
  ]);

const urlB64ToUint8Array = (base64String: string): Uint8Array => {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let index = 0; index < rawData.length; ++index) {
    outputArray[index] = rawData.charCodeAt(index);
  }
  return outputArray;
};

const fetchPublicKey = async (): Promise<string> => {
  const cached = localStorage.getItem(PUBLIC_KEY_STORAGE_KEY) ?? "";
  if (cached) return cached;
  const fresh = (await getContainer().getNotificationsService().getPublicKey()) ?? "";
  if (fresh) localStorage.setItem(PUBLIC_KEY_STORAGE_KEY, fresh);
  return fresh;
};

const subscribeUser = async (): Promise<void> => {
  const key = await fetchPublicKey();
  if (!key) throw new Error("public key not available");
  const swRegistration = await swReadyOrTimeout();
  // Cast to BufferSource — newer TS lib types make `Uint8Array<ArrayBufferLike>` non-assignable
  // to `PushSubscriptionOptionsInit.applicationServerKey` directly.
  const applicationServerKey = urlB64ToUint8Array(key) as BufferSource;
  const pushSubscription = await swRegistration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey,
  });
  const p256dh = pushSubscription.getKey("p256dh");
  const auth = pushSubscription.getKey("auth");
  await getContainer()
    .getNotificationsService()
    .subscribeTo({
      endpoint: pushSubscription.endpoint,
      expirationTime: pushSubscription.expirationTime || 0,
      key: p256dh ? btoa(String.fromCharCode.apply(null, Array.from(new Uint8Array(p256dh)))) : "",
      auth: auth ? btoa(String.fromCharCode.apply(null, Array.from(new Uint8Array(auth)))) : "",
    });
};

const unsubscribeUser = async (): Promise<void> => {
  const swRegistration = await swReadyOrTimeout();
  const subscription = await swRegistration.pushManager.getSubscription();
  if (!subscription) return;
  // Backend before browser: if the backend call fails the toggle reverts to "on" and the
  // browser subscription is still live, so a retry re-runs the backend call. The reverse
  // order would orphan the backend record forever once the browser side is gone.
  await getContainer()
    .getNotificationsService()
    .unSubscribeTo({
      endpoint: subscription.endpoint,
      expirationTime: subscription.expirationTime || 0,
      key: "",
      auth: "",
    });
  await subscription.unsubscribe();
};

export function NotificationsComponent() {
  const [supported] = useState(isPushSupported);
  const [permission, setPermission] = useState<PushPermission>("prompt");
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);

  useEffect(() => {
    if (!supported) return;
    let ignore = false;

    const init = async (): Promise<void> => {
      try {
        const swRegistration = await swReadyOrTimeout();
        const subscription = await swRegistration.pushManager.getSubscription();
        const permissionState = await swRegistration.pushManager.permissionState({ userVisibleOnly: true });
        if (ignore) return;

        setPermission(permissionState);
        if (permissionState === "granted") {
          const subscribed = await getContainer()
            .getNotificationsService()
            .getSubscription(subscription?.endpoint || "");
          if (ignore) return;
          setIsSubscribed(subscribed);
        } else {
          setIsSubscribed(false);
        }
      } catch (error) {
        if (!ignore) {
          // eslint-disable-next-line no-console
          console.error("[NotificationsComponent] Failed to initialise push status", error);
        }
      }
    };

    init();
    return () => {
      ignore = true;
    };
  }, [supported]);

  const handleToggle = async (nextChecked: boolean): Promise<void> => {
    if (isUpdating) return;
    setIsUpdating(true);
    setIsSubscribed(nextChecked);
    try {
      if (nextChecked) {
        if (permission === "granted") {
          await subscribeUser();
        } else {
          const result = await Notification.requestPermission();
          const normalised: PushPermission = result === "default" ? "prompt" : result;
          setPermission(normalised);
          if (result === "granted") {
            await subscribeUser();
          } else {
            setIsSubscribed(false);
          }
        }
      } else {
        await unsubscribeUser();
      }
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error("[NotificationsComponent] Failed to update push subscription", error);
      setIsSubscribed(!nextChecked);
      addToast(
        // eslint-disable-next-line @typescript-eslint/no-empty-function -- no action on toast click
        () => {},
        t("profile.settings.saveErrorTitle", undefined, "Setting not saved"),
        t("profile.settings.saveErrorMessage", undefined, "Could not save. Please try again."),
        undefined,
        5000,
      );
    } finally {
      setIsUpdating(false);
    }
  };

  if (!supported) return null;

  const label = t("profile.settings.notifications-title");
  const helpText = t("profile.settings.notifications-help");
  const blocked = permission === "denied";

  return (
    <ProfileSettingsRow
      data-testid="notifications-settings-row"
      id={TOGGLE_ID}
      helpId={HELP_ID}
      label={label}
      helpText={helpText}
      className="compact"
    >
      <InputSwitch
        data-testid="profile-notifications-checkbox"
        id={TOGGLE_ID}
        checked={isSubscribed}
        onChange={(event) => handleToggle(event.target.checked)}
        disabled={blocked || isUpdating}
        aria-label={label}
        aria-describedby={HELP_ID}
      />
      {blocked && <p className="helpText">{t("profile.settings.notifications-blocked-label")}</p>}
    </ProfileSettingsRow>
  );
}

export const Checkbox = (props: { checked?: boolean; onChange?: (e?: ChangeEvent<HTMLInputElement>) => void; disabled?: boolean; "data-testid"?: string }) => (
  <div className={"switch"}>
    <input
      type="checkbox"
      id="switch"
      className={"switch__input"}
      checked={props.checked}
      onChange={props.onChange}
      disabled={props.disabled}
      data-testid={props["data-testid"]}
    />
    <label
      htmlFor="switch"
      className="switch__label switch__label--muted"
    ></label>
  </div>
);

export const BonusCheckbox = (props: { checked?: boolean; onChange?: (checked: boolean) => void; disabled?: boolean; "data-testid"?: string }) => {
  const handleChange = () => {
    props.onChange?.(!props.checked);
  };
  return (
    <div className={"switch"}>
      <input
        type="checkbox"
        id="toggle-bonus"
        className={"switch__input"}
        defaultChecked={props.checked}
        onChange={handleChange}
        disabled={props.disabled}
        data-testid={props["data-testid"]}
      />
      <label
        htmlFor="toggle-bonus"
        className="switch__label switch__label--muted"
      ></label>
    </div>
  );
};

export default NotificationsComponent;
