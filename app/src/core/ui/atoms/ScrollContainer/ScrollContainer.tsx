import "./scrollContainer.scss";
import { ReactNode } from "react";

interface ScrollContainerProps {
  children: ReactNode;
  "data-testid"?: string;
}

function ScrollContainer({ children, "data-testid": dataTestId }: ScrollContainerProps) {
  return (
    <div
      className="scroll-container"
      data-testid={dataTestId}
    >
      <div className="scroll-container__content">{children}</div>
    </div>
  );
}

export default ScrollContainer;
