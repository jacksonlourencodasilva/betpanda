import React from "react";
import { BaseContent, StyledText } from "../contenful/types";
import { DynamicContentView } from "../landingpage/pagesection/DynamicContentView";
import { StyledTextComponent } from "../landingpage/pagesection/HeroBannerTwoColumnsComponent";

// DynamicContentView has no mapping for a bare styled-text block, and adding one there would start
// rendering it on every page whose dynamic zone already allows it, so the lobby renders it itself.
const STYLED_TEXT_COMPONENT = "general.styled-text";

interface SportsbookLobbyContentProps {
  content: BaseContent[];
  loggedIn?: boolean;
}

export default function SportsbookLobbyContent({ content, loggedIn }: SportsbookLobbyContentProps): JSX.Element {
  return (
    <div
      className="sportsbook-lobby-content"
      data-testid="sportsbook-lobby-content"
    >
      {content.map((block, index) =>
        block.__component === STYLED_TEXT_COMPONENT ? (
          <StyledTextComponent
            key={index}
            st={block as StyledText}
            loggedIn={loggedIn}
          />
        ) : (
          <DynamicContentView
            key={index}
            dynamicContent={[block]}
            loggedIn={loggedIn}
          />
        ),
      )}
    </div>
  );
}
