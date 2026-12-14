import { INLINES, Inline } from "@contentful/rich-text-types";
import * as React from "react";
import { FooterPayload } from "../contenful/types";
import "./styles/FooterText.scss";
import { renderContentAsComponent } from "../contentutils";

interface Props {
  footer: FooterPayload;
}

export const richTextOptions = {
  renderNode: {
    [INLINES.ENTRY_HYPERLINK]: (node: Inline, next: React.ReactNode) => {
      if (node.data.target.fields) {
        return <a href={`/info/${node.data.target.fields.id}`}>{next}</a>;
      } else {
        // An unresolved entry target still carries its link text; render it unlinked
        // rather than dropping the copy.
        return <>{next}</>;
      }
    },
  },
};

const FooterText: React.FC<Props> = ({ footer }) => {
  return <div className={"footerTextcontainer"}>{footer.text && renderContentAsComponent(footer.text, richTextOptions)}</div>;
};

export default FooterText;
