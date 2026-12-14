import { useEffect, useRef } from "react";
import { fetchContent } from "../../../contenful/ContentfulActions";
import { ContentStatus } from "../../../contenful/ContentfulReducer";
import { ContentModelName } from "../../../contenful/types";
import { getContainer } from "../../../ioc/IOCSetup";
import { useAppDispatch, useAppSelector } from "../../../RootReducer";
import { fetchSettings } from "../../../settings/SettingsActions";

// The active locale lives in the settings service, not the store; reading it through a selector
// re-reads it on every store update, which is how a language switch reaches the header.
function selectActiveLanguage(): string {
  return getContainer().getSettingsService().getActiveLocale().code;
}

/** The active language, re-read on every store update so a language switch re-renders the caller. */
export function useActiveLanguage(): string {
  return useAppSelector(selectActiveLanguage);
}

/**
 * True once the GLOBAL fetch has settled without content: it failed, or it succeeded with nothing
 * for the locale. No logo is coming then, so a header must not wait for one.
 */
export function useGlobalUnavailable(): boolean {
  return useAppSelector((state) => {
    const status = state.contentful.contentModelStatus?.[ContentModelName.GLOBAL];
    return status === ContentStatus.ERROR || (status === ContentStatus.SUCCESS && state.contentful.global === undefined);
  });
}

/**
 * Loads what a site header renders from: the GLOBAL content (logo) when it is missing on mount and
 * again on every language change, and the settings when they are missing on mount.
 */
export function useHeaderContent(): void {
  const dispatch = useAppDispatch();
  const language = useActiveLanguage();
  const hasGlobal = useAppSelector((state) => state.contentful.global !== undefined);
  const hasSettings = useAppSelector((state) => state.settings.settings !== undefined);
  const previousLanguage = useRef<string | null>(null);

  useEffect(() => {
    const previous = previousLanguage.current;
    previousLanguage.current = language;

    const isFirstRun = previous === null;
    const globalMissingOnFirstRun = isFirstRun && !hasGlobal;
    // GLOBAL is per locale, so a language change refetches even when content is loaded.
    const languageChanged = !isFirstRun && language !== "" && language !== previous;

    if (globalMissingOnFirstRun || languageChanged) {
      dispatch(fetchContent(ContentModelName.GLOBAL, language));
    }
  }, [dispatch, hasGlobal, language]);

  const settingsMissingOnMount = useRef(!hasSettings);
  useEffect(() => {
    if (settingsMissingOnMount.current) {
      dispatch(fetchSettings());
    }
  }, [dispatch]);
}
