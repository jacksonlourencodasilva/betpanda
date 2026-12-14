import "./styles/LanguageMenu.scss";
import { FlagIcon, FlagIconCode } from "react-flag-kit";
import { Locale } from "../../contenful/types";
import { getCountryByLocale } from "../../i18n";
import DropdownArrow from "../../layout/DropdownArrow";
import flagOffset from "./flagOffset.json";
import { Icon } from "../../core/ui/atoms/Icon/Icon";

const ActiveItem = (props: { locale?: Locale; clicked: boolean }) => {
  let country = "";
  const langCountry = props.locale && props.locale.code.split("-");
  let offset = "5%";
  if (langCountry && langCountry.length == 2) {
    country = langCountry[1];
    const fo = props.locale && flagOffset[props.locale.code as keyof typeof flagOffset];
    if (fo && fo.length > 0) {
      offset = fo;
    }
  }

  return (
    <div className={"dropdownItem active"}>
      {props.locale && (
        <div className={"item active"}>
          <div className={"flag-button-container"}>
            <span className={"flagIcon"}>
              {country && country.length > 0 ? (
                <FlagIcon
                  code={getCountryByLocale(props.locale.code) as FlagIconCode}
                  size={44}
                  style={{ position: "absolute", left: `-${offset}`, clip: "auto" }}
                />
              ) : (
                <Icon name="materialLanguage" />
              )}
            </span>
            <DropdownArrow
              className="activeItemComponent"
              showDropdown={props.clicked}
              marginLeft={`25px`}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default ActiveItem;
