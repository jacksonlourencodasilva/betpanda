import React, { ReactNode } from "react";
import { documentToReactComponents } from "@contentful/rich-text-react-renderer";
import { BLOCKS, Block } from "@contentful/rich-text-types";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { NormalComponents } from "react-markdown/lib/complex-types";
import type { ReactMarkdownProps, SpecialComponents } from "react-markdown/lib/ast-to-react";
import { OptionalLink } from "../landingpage/pagesection/HeroBannerTwoColumnsComponent";

export function toHeading(str?: string): string {
  if (!str) {
    return "";
  }
  return str.toLocaleLowerCase().replaceAll(" ", "").replaceAll(".", "");
}

const infoPageMarkdownRenderComponents: Partial<Omit<NormalComponents, keyof SpecialComponents> & SpecialComponents> = {
  a: (props: React.ClassAttributes<HTMLAnchorElement> & React.AnchorHTMLAttributes<HTMLAnchorElement> & ReactMarkdownProps): ReactNode => {
    return <OptionalLink to={props.href}>{props.children}</OptionalLink>;
  },
  p: (props: React.ClassAttributes<HTMLParagraphElement> & React.HTMLAttributes<HTMLParagraphElement> & ReactMarkdownProps): ReactNode => {
    return <span>{props.children}</span>;
  },
  h1: (props: React.ClassAttributes<HTMLHeadingElement> & React.HTMLAttributes<HTMLHeadingElement> & ReactMarkdownProps): ReactNode => {
    let id = "";
    if (typeof props.children === "string") {
      id = "title" + toHeading(props.children);
    }
    return <h1 id={id}>{props.children}</h1>;
  },
  h2: (props: React.ClassAttributes<HTMLHeadingElement> & React.HTMLAttributes<HTMLHeadingElement> & ReactMarkdownProps): ReactNode => {
    let id = "";
    if (typeof props.children === "string") {
      id = "title" + toHeading(props.children);
    }
    return <h2 id={id}>{props.children}</h2>;
  },
  h3: (props: React.ClassAttributes<HTMLHeadingElement> & React.HTMLAttributes<HTMLHeadingElement> & ReactMarkdownProps): ReactNode => {
    let id = "";
    if (typeof props.children === "string") {
      id = "title" + toHeading(props.children);
    }
    return <h3 id={id}>{props.children}</h3>;
  },
  img: (props: React.ClassAttributes<HTMLImageElement> & React.ImgHTMLAttributes<HTMLImageElement> & ReactMarkdownProps): ReactNode => {
    const { alt, src } = props;

    const dimensions = /=(\d+)x(\d+)/;
    const size = src ? src.match(dimensions) : null;
    const parsedSrc = src ? src.replace(dimensions, "").trim() : "";
    const imgAlt = alt;

    const width = size && !isNaN(Number(size[1])) ? size[1] : undefined;
    const height = size && !isNaN(Number(size[2])) ? size[2] : undefined;
    const sanitizedAlt = imgAlt || "Image";

    return (
      <img
        alt={sanitizedAlt}
        width={width}
        height={height}
        src={parsedSrc}
      />
    );
  },
};

interface RichTextOptions {
  renderNode: Record<string, (node: Block, children: ReactNode) => ReactNode>;
}

export function documentToReactComponentsLocal(rich: string, options: RichTextOptions) {
  if (typeof rich === "string") {
    return (
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={infoPageMarkdownRenderComponents}
      >
        {rich}
      </ReactMarkdown>
    );
  }
  return documentToReactComponents(rich, options);
}

export const richTextOptions = {
  renderNode: {
    [BLOCKS.HEADING_2]: (node: Block, children: ReactNode) => {
      let id = "";
      if ((node?.content?.length ?? 0) == 1 && node.content?.[0]?.nodeType == "text" && typeof node.content?.[0]?.value == "string") {
        id = "title" + toHeading(node.content[0].value);
      }
      return <h2 id={id}>{children}</h2>;
    },
    [BLOCKS.HEADING_3]: (node: Block, children: ReactNode) => {
      let id = "";
      if ((node?.content?.length ?? 0) == 1 && node.content?.[0]?.nodeType == "text" && typeof node.content?.[0]?.value == "string") {
        id = "title" + toHeading(node.content[0].value);
      }
      return <h3 id={id}>{children}</h3>;
    },
    [BLOCKS.EMBEDDED_ASSET]: (node: Block) => {
      const { title, description, file } = node.data.target.fields;
      const mimeType = file.contentType;
      const mimeGroup = mimeType.split("/")[0];

      if (mimeGroup == "image") {
        return (
          <img
            title={title ? title : null}
            alt={description ? description : "info"}
            src={file.url}
          />
        );
      } else {
        return <span style={{ backgroundColor: "red", color: "white" }}> {mimeType} embedded asset </span>;
      }
    },
    [BLOCKS.TABLE]: (node: Block, children: ReactNode) => {
      return <table>{children}</table>;
    },
    [BLOCKS.TABLE_ROW]: (node: Block, children: ReactNode) => {
      return <tr>{children}</tr>;
    },
    [BLOCKS.TABLE_CELL]: (node: Block, children: ReactNode) => {
      return <td>{children}</td>;
    },
    [BLOCKS.TABLE_HEADER_CELL]: (node: Block, children: ReactNode) => {
      return <th>{children}</th>;
    },
  },
};
