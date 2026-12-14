import * as React from "react";
import { Link } from "react-router-dom";
import type { NormalComponents } from "react-markdown/lib/complex-types";
import type { ReactMarkdownProps, ReactNode, SpecialComponents } from "react-markdown/lib/ast-to-react";
import { isExternalLink } from "../utils/linkUtils";

/**
 * Factory function to create markdown renderer components for popup modals.
 * Links in the markdown will close the modal when clicked.
 *
 * @param onLinkClick - Callback function to execute when a link is clicked (typically closes the modal)
 * @returns Markdown renderer components configured for popup use
 */
export const createPopupMarkdownComponents = (onLinkClick: () => void): Partial<Omit<NormalComponents, keyof SpecialComponents> & SpecialComponents> => {
  return {
    a: (props: React.ClassAttributes<HTMLAnchorElement> & React.AnchorHTMLAttributes<HTMLAnchorElement> & ReactMarkdownProps): ReactNode => {
      const href = props.href || "";
      const external = isExternalLink(href);

      const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
        // Close modal when link is clicked
        onLinkClick();

        // For external links, open in new tab if no target specified
        if (external) {
          if (!props.target) {
            e.preventDefault();
            window.open(href, "_blank", "noopener,noreferrer");
          }
        }
        // For internal links, React Router will handle navigation
      };

      if (external) {
        return (
          <a
            href={href}
            onClick={handleLinkClick}
            target="_blank"
            rel="noopener noreferrer"
          >
            {props.children}
          </a>
        );
      } else {
        // Internal link - use React Router Link
        return (
          <Link
            to={href}
            onClick={handleLinkClick}
          >
            {props.children}
          </Link>
        );
      }
    },
    p: (props: React.ClassAttributes<HTMLParagraphElement> & React.HTMLAttributes<HTMLParagraphElement> & ReactMarkdownProps): ReactNode => {
      return <span>{props.children}</span>;
    },
  };
};
