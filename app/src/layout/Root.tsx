import React from "react";
import "./styles/Root.scss";
import { AppState } from "../RootReducer";
import { connect } from "react-redux";

interface Props {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  mobile?: boolean;
}

const Root: React.FC<Props> = (props: Props) => {
  return (
    <div
      className={"root-container " + (props.mobile ? " mobile " : "") + (props.className ? " " + props.className : "")}
      id={"pageContainer"}
      style={props.style ? props.style : {}}
    >
      <div className={`${props.className ? props.className : "root"}-wrapper`}>{props.children}</div>
    </div>
  );
};

export default connect((state: AppState) => {
  return {
    mobile: state.settings.mobile,
  };
})(Root);
