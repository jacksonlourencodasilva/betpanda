import React from "react";
import "./styles/Page.scss";

interface Props {
  children: React.ReactNode;
  style?: React.CSSProperties;
}

const Page: React.FC<Props> = (props: Props) => {
  return (
    <div
      className={`page`}
      style={props.style}
    >
      {props.children}
    </div>
  );
};

export default Page;
