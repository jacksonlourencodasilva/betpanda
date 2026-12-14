import React, { createContext, useContext, useState, ReactNode } from "react";
import { EligibleSsoResponseStatus } from "./ssoUtils";

interface SsoContextType {
  isProcessingSsoLogin: boolean;
  setProcessingSsoLogin: (value: boolean) => void;
  ssoResponseStatus: SsoResponseStatus | null;
  setSsoResponseStatus: (value: SsoResponseStatus | null) => void;
}

interface SsoResponseStatus {
  status: EligibleSsoResponseStatus;
  message: string;
}

const SsoContext = createContext<SsoContextType | undefined>(undefined);

/**
 * Custom hook to access the SsoContext
 * This is required for Sso to execute isolated from other authentication flows.
 * @returns {SsoContextType} The SsoContextType
 * @throws {Error} If useSsoContext is used outside of SsoProvider
 */
export const useSsoContext = () => {
  const context = useContext(SsoContext);
  if (!context) {
    throw new Error("useSsoContext must be used within SsoProvider");
  }
  return context;
};

interface SsoProviderProps {
  children: ReactNode;
}

export const SsoProvider: React.FC<SsoProviderProps> = ({ children }) => {
  const [isProcessingSsoLogin, setIsProcessingSsoLogin] = useState(false);
  const [ssoResponseStatus, setSsoResponseStatus] = useState<SsoResponseStatus | null>(null);

  return (
    <SsoContext.Provider value={{ isProcessingSsoLogin, setProcessingSsoLogin: setIsProcessingSsoLogin, ssoResponseStatus, setSsoResponseStatus }}>
      {children}
    </SsoContext.Provider>
  );
};
