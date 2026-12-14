import * as React from "react";
import "./styles/FooterTextButton.scss";

interface Props {
  onClick: (nameId: string) => void;
  title: string;
  nameId: string;
  highlight: boolean;
}

const FooterTextButton: React.FC<Props> = ({ onClick, title, nameId, highlight }) => {
  return (
    <div className={"footer-text-button-container"}>
      <span
        onClick={() => onClick(nameId)}
        className={highlight ? "text highlight" : "text"}
      >
        {title}
      </span>
    </div>
  );
};

export default FooterTextButton;
