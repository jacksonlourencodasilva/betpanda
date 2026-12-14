import React from "react";
import "./styles/InnerPage.scss";

interface Props {
  children: React.ReactNode;
  style?: React.CSSProperties;
}

const InnerPage: React.FC<Props> = (props: Props) => {
  return (
    <div
      style={props.style}
      className={"innerPage"}
    >
      {props.children}
    </div>
  );
};

export default InnerPage;
