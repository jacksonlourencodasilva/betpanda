import React, { useState } from "react";
import "./ShowHidePassword.scss";
import { Icon } from "../../core/ui/atoms/Icon/Icon";

interface Props {
  children: (props: { show: boolean }) => React.ReactElement;
}

export function ShowHidePassword(props: Props) {
  const [showPassword, setShowPassword] = useState(false);

  const toggle = () => {
    setShowPassword(!showPassword);
  };

  return (
    <div className={"form-group password"}>
      <div className={"input-password-wrapper"}>
        {props.children({
          show: showPassword,
        })}
      </div>
      <span
        className={"eye-password"}
        id="eyePassword"
        onClick={toggle}
      >
        <Icon name={showPassword ? "materialVisibility" : "materialVisibilityOff"} />
      </span>
    </div>
  );
}

ShowHidePassword.displayName = "ShowHidePassword";
