import { useEffect } from "react";
import { useDispatch } from "react-redux";
import { ReCaptchaAction, Settings } from "./http/protocol";
import { captchaLoaded } from "./navigation/NavigationActions";

export const ReCaptcha = (props: { siteKey?: string }) => {
  const dispatch = useDispatch();

  const loadScript = () => {
    const script = document.createElement("script");
    script.async = true;
    script.type = "text/javascript";
    script.src = "https://www.google.com/recaptcha/api.js?render=" + props.siteKey;
    script.addEventListener("load", () => {
      dispatch(captchaLoaded());
    });
    document.head.appendChild(script);
  };

  useEffect(() => {
    loadScript();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch]);
  return <div></div>;
};
export const isReCaptchaActionEnabled = (action: ReCaptchaAction, settings?: Settings) => {
  if (settings?.reCaptchaSettings?.enabled) {
    if (settings.reCaptchaSettings.actions?.find((a) => a == action)) {
      return true;
    }
  }
  return false;
};
export const executeCaptcha = (action: ReCaptchaAction, siteKey?: string): Promise<string> => {
  const p = new Promise<string>((resolve, reject) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const c = (window as any).grecaptcha;
    if (!c) {
      reject("No captcha available in window");
    }
    try {
      c.ready(() => {
        c.execute(siteKey, { action: action }).then((token: string) => {
          resolve(token);
        });
      });
    } catch (e) {
      reject(e);
    }
  });
  return p;
};
