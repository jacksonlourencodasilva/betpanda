import * as React from "react";
import { Fragment } from "react";
import { connect } from "react-redux";
import { getContainer } from "./ioc/IOCSetup";

export interface Translation {
  lng?: string;
  value?: string;
}
interface Props {
  defaultTranslation?: string;
  selectedLanguage?: string;
  translations?: Translation[];
}

type LanguageMap = { [key: string]: string };

/**
 * maps a string -> string map to a list of languages entries in the format of
 * { lng : key, value : value}
 * @param map
 */
export const mapToTranslations = (map?: LanguageMap): Translation[] => {
  if (!map) {
    return [];
  }
  return Object.keys(map).map((k) => {
    return { lng: k, value: map[k] };
  });
};

export function getTranslation(selectedLanguage?: string, defaultTranslation?: string, translations?: Translation[]) {
  if (!selectedLanguage) {
    return defaultTranslation;
  }

  if (!translations) {
    return defaultTranslation;
  }
  let match = translations.filter((t) => t.lng && t.value).find((t) => t.lng == selectedLanguage);

  if (!match) {
    match = translations
      .map((t) => ({ lng: t.lng ? t.lng.split("-")[0] : undefined, value: t.value }))
      .filter((t) => t.lng && t.value)
      .find((t) => t.lng == selectedLanguage);
  }
  if (match) {
    return match.value;
  } else {
    return defaultTranslation;
  }
}

export class Translator extends React.Component<Props> {
  getTranslation() {
    const selectedLanguage = this.props.selectedLanguage;
    const translations = this.props.translations;
    const defaultTranslation = this.props.defaultTranslation;
    return getTranslation(selectedLanguage, defaultTranslation, translations);
  }
  render() {
    return <Fragment>{this.getTranslation()}</Fragment>;
  }
}

function mapStateToProps() {
  return {
    selectedLanguage: getContainer().getSettingsService().getActiveLocale().code,
  };
}
export default connect(mapStateToProps)(Translator);
