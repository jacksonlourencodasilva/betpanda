import React, { useEffect, useState } from "react";
import { Helmet } from "react-helmet";
import { Link } from "react-router-dom";
import "./NotFoundPage.scss";
import { NotFound404Svg } from "./NotFound404Svg";
import { fetchAndParseContent, fetchNotFoundPage } from "../contenful/ContentfulActions";
import { ContentModelName, NotFoundPageButton, NotFoundPageContent } from "../contenful/types";
import { t } from "../i18n";
import { getContainer } from "../ioc/IOCSetup";
import { useAppDispatch, useAppSelector } from "../RootReducer";
import { BrandLogo } from "../ui/navigation/BrandLogo";
import { documentToReactComponentsLocal, richTextOptions } from "../utils/RichTextUtils";

const CASINO_ROUTE = "/casino";

const NotFoundPage = () => {
  const [content, setContent] = useState<NotFoundPageContent | undefined>(undefined);
  // Gate the first paint of the dynamic content until the CMS fetch settles, so the
  // page renders once with the resolved content instead of flashing the coded defaults.
  const [isLoaded, setIsLoaded] = useState(false);
  const dispatch = useAppDispatch();
  const global = useAppSelector((state) => state.contentful.global);
  const activeLng = getContainer().getSettingsService().getActiveLocale().code;

  useEffect(() => {
    let active = true;
    fetchNotFoundPage(activeLng)
      .then((result) => {
        if (active) {
          setContent(result);
        }
      })
      .finally(() => {
        if (active) {
          setIsLoaded(true);
        }
      });
    return () => {
      active = false;
    };
  }, [activeLng]);

  // The nav normally loads the CMS `global` model, but it never mounts on this
  // route (the 404 is outside MenusLayout), so fetch it here for the logo.
  useEffect(() => {
    if (!global) {
      dispatch(fetchAndParseContent(ContentModelName.GLOBAL, activeLng));
    }
  }, [global, activeLng, dispatch]);

  const imageUrl = content?.image?.fields?.file?.url;

  // The title <h1> is always present for screen-reader/SEO: visible when Strapi
  // supplies a heading, otherwise sr-only with the localizable i18n default.
  const title = content?.heading;

  // Render every CMS button (no cap); the first gets primary styling, the rest
  // secondary. Styling is positional and hardcoded here, not a CMS field.
  const buttons: NotFoundPageButton[] =
    content?.buttons && content.buttons.length > 0
      ? content.buttons
      : [
          { label: t("not-found-page.primary-button", undefined, "Home page"), url: "/" },
          { label: t("not-found-page.secondary-button", undefined, "Casino games"), url: CASINO_ROUTE },
        ];

  return (
    <div
      className="not-found-page"
      data-testid="not-found-page"
    >
      <Helmet>
        <meta
          name="prerender-status-code"
          content="404"
        />
      </Helmet>

      {global && (
        <Link
          to="/"
          className="not-found-page__logo-link"
          data-testid="not-found-logo-link"
        >
          <BrandLogo global={global} />
        </Link>
      )}

      {isLoaded && (
        <div className="not-found-page__content">
          <div className="not-found-page__title">
            {imageUrl ? (
              <img
                className="not-found-page__image"
                src={imageUrl}
                // Decorative: the <h1> below carries the page heading semantics.
                alt=""
              />
            ) : (
              <NotFound404Svg className="not-found-page__image" />
            )}

            <h1 className={title ? "not-found-page__heading" : "not-found-page__heading visually-hidden"}>
              {title || t("not-found-page.heading", undefined, "Page not found")}
            </h1>
          </div>

          <div className="not-found-page__body">
            {content?.body ? (
              documentToReactComponentsLocal(content.body, richTextOptions)
            ) : (
              <p>{t("not-found-page.body", undefined, "The page you are looking for does not exist or has been moved.")}</p>
            )}
          </div>

          <div className="not-found-page__actions">
            {buttons.map((button, index) => (
              <Link
                key={`${button.url}-${button.label}`}
                to={button.url}
                className={index === 0 ? "btn btn-cta" : "btn btn-secondary"}
                data-testid={`not-found-cta-${index}`}
              >
                {button.label}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotFoundPage;
