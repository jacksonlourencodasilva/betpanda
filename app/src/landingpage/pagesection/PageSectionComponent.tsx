import React from "react";
import { PageSection } from "../../contenful/types";
import "./styles/Section.scss";
import { documentToReactComponents } from "@contentful/rich-text-react-renderer";
import ReactMarkdown from "react-markdown";
import { DefaultMarkdownRenderComponents } from "../../contentutils";
import remarkGfm from "remark-gfm";
import { FadeInImage } from "../../core/ui/molecules/FadeInImage/FadeInImage";
import clsx from "clsx";

interface ColumnProps {
  section: PageSection;
}

const ColumnText = (props: ColumnProps) => {
  const stringType = typeof props.section?.text === "string";
  return (
    <div
      className={props.section.image === undefined ? `${"columnText"} ${"fullColumnText"}` : "columnText"}
      style={{ color: props.section.textColor }}
    >
      {!stringType && documentToReactComponents(props.section.text)}
      {stringType && (
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          components={DefaultMarkdownRenderComponents}
        >
          {props.section.text}
        </ReactMarkdown>
      )}
    </div>
  );
};

const ColumnImage = (props: ColumnProps) => {
  const url: string = props.section.image?.fields?.file?.url || "";
  const width: number | undefined = props.section.image?.fields?.file?.details?.image?.width;
  const height: number | undefined = props.section.image?.fields?.file?.details?.image?.height;
  const imgName = props.section.image?.fields?.title;
  return (
    <div className="columnImage">
      <div className={clsx("image-2", imgName)}></div>
      <FadeInImage
        alt="column"
        src={url}
        width={width}
        height={height}
      />
    </div>
  );
};

const Row = (props: Props) => {
  return (
    <div className={"row"}>
      {props.section.image === undefined ? (
        <ColumnText section={props.section} />
      ) : (
        <React.Fragment>
          {props.mobile ? (
            <React.Fragment>
              <ColumnImage section={props.section} />
              <ColumnText section={props.section} />
            </React.Fragment>
          ) : props.section.imageLeftSide ? (
            <React.Fragment>
              <ColumnImage section={props.section} />
              <ColumnText section={props.section} />
            </React.Fragment>
          ) : (
            <React.Fragment>
              <ColumnText section={props.section} />
              <ColumnImage section={props.section} />
            </React.Fragment>
          )}
        </React.Fragment>
      )}
    </div>
  );
};

interface Props {
  section: PageSection;
  mobile: boolean;
}

const PageSectionComponent = (props: Props) => {
  const classNameContentful = props.section.cssClassName ? props.section.cssClassName : "";
  return (
    <div
      className={`page-section section ${props.section.name} ${classNameContentful}`}
      style={{ borderColor: props.section.borderColor, backgroundColor: props.section.backgroundColor }}
    >
      <Row
        mobile={props.mobile}
        section={props.section}
      />
    </div>
  );
};

export default PageSectionComponent;
