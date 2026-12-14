import React from "react";
import { GoogleOneTapFrontendSettings } from "../http/protocol";
import { GoogleOneTap } from "./GoogleOneTap";
import { SsoProvider } from "./SsoContext";
import SsoMessageListener from "./SsoMessageListener";
import SsoNavigationHandler from "./SsoNavigationHandler";
import { SsoResponseMessageDialog } from "./SsoResponseMessageDialog";

interface SsoHandlerProps {
  googleOneTapSettings?: GoogleOneTapFrontendSettings;
}

/**
 * One Tap renders inside this provider rather than beside it so that a login the platform refuses
 * — a blocked country, the registration cooldown, self-exclusion — reaches the same dialog the
 * popup flow uses. Mounted outside it, the refusal would be dispatched into login state that
 * nothing renders, and the player would see the prompt vanish with no explanation.
 */
function SsoHandler({ googleOneTapSettings }: SsoHandlerProps) {
  return (
    <SsoProvider>
      <SsoMessageListener />
      <SsoNavigationHandler />
      <SsoResponseMessageDialog />
      <GoogleOneTap settings={googleOneTapSettings} />
    </SsoProvider>
  );
}

export default SsoHandler;
