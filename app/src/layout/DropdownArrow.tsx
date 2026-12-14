import React from "react";
import "./styles/DropdownArrow.scss";
import { Icon } from "../core/ui/atoms/Icon/Icon";

interface Props {
  className: string;
  showDropdown: boolean;
  marginLeft?: string;
  "data-testid"?: string;
}

const DropdownArrow = (props: Props) => {
  return (
    <span className={"arrow-icon"}>
      <Icon
        name={props.showDropdown ? "materialArrowDropUp" : "materialArrowDropDown"}
        data-testid={props["data-testid"]}
      />
    </span>
  );
};

export default DropdownArrow;
