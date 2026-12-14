import "./styles/LanguageMenu.scss";
import { FlagIcon, FlagIconCode } from "react-flag-kit";
import { Locale } from "../../contenful/types";
import { getCountryByLocale } from "../../i18n";
import locales from "../../locales.json";

const Item = (props: { locale: Locale; onClick: (language?: string) => void }) => {
  let country = "";
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const primaryDialect = (locales["primary-dialects"] as any)[props.locale.code] || "";
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let languageName = ((locales["language-names"] as any)[primaryDialect] && (locales["language-names"] as any)[primaryDialect][0]) || "";

  const langCountry = props.locale.code.split("-");
  if (langCountry.length == 2) {
    country = langCountry[1];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    languageName = ((locales["language-names"] as any)[props.locale.code] && (locales["language-names"] as any)[props.locale.code][0]) || "";
  }

  return (
    <div
      onClick={() => {
        props.onClick(props.locale.code);
      }}
      className={"dropdownItem"}
    >
      {props.locale && (
        <div className={"item"}>
          <span style={{ paddingLeft: "10px" }}>
            {country && country.length > 0 ? (
              <FlagIcon
                code={getCountryByLocale(props.locale.code) as FlagIconCode}
                size={29}
              />
            ) : (
              <span style={{ width: "29px", display: "inline-block" }}>{props.locale.code.toUpperCase()}</span>
            )}{" "}
            {languageName}
          </span>
        </div>
      )}
    </div>
  );
};

export default Item;
