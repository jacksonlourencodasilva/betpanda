import { useEffect } from "react";
import { Redirect, useParams } from "react-router";
import { Link } from "react-router-dom";
import { renderContentAsComponent } from "../contentutils";
import Page from "../layout/Page";
import Root from "../layout/Root";
import "./styles/NewsPage.scss";
import moment from "moment";
import MetaHelmet from "../utils/MetaHelmet";
import { t } from "../i18n";
import NextPrevArticles from "./NextPrevArticles";
import { BLOCKS, INLINES, Block, Inline } from "@contentful/rich-text-types";
import { NEWS_PATH, toArticleSlug } from "./newsRepository";
import { NewsUnavailableMeta } from "./NewsUnavailableMeta";
import { useNewsArticle, useNewsNeighbours } from "./useNews";

export const richTextOptions = {
  renderNode: {
    [BLOCKS.EMBEDDED_ASSET]: (node: Block) => {
      const { title, description, file } = node.data.target.fields;
      const mimeType = file.contentType;
      const mimeGroup = mimeType.split("/")[0];

      if (mimeGroup == "image") {
        return (
          <img
            title={title ? title : null}
            alt={description ? description : "Article"}
            src={file.url}
          />
        );
      } else {
        return <span style={{ backgroundColor: "red", color: "white" }}> {mimeType} embedded asset </span>;
      }
    },
    [INLINES.HYPERLINK]: (node: Inline, children: React.ReactNode) => {
      if (node?.data?.uri?.includes("youtube.com/embed")) {
        return (
          <span className="iframe-container">
            <iframe
              className="responsive-iframe"
              width="420"
              height="315"
              src={node.data.uri}
              allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
              frameBorder="0"
              allowFullScreen
            ></iframe>
          </span>
        );
      } else if (node?.data?.uri?.includes("player.vimeo.com/video")) {
        return (
          <span className="iframe-container">
            <iframe
              className="responsive-iframe"
              width="420"
              height="315"
              src={node.data.uri}
              frameBorder="0"
              allowFullScreen
            ></iframe>
          </span>
        );
      } else if (node?.data?.uri?.startsWith?.("/")) {
        return <Link to={node.data.uri}>{children}</Link>;
      } else {
        return (
          <a
            href={node?.data?.uri ?? "#"}
            target="_blank"
            rel="noreferrer"
          >
            {children}
          </a>
        );
      }
    },
  },
};

/** A single news article, resolved from the normalised slug in the route. */
export function ArticleView(): JSX.Element | null {
  const { slug } = useParams<{ slug?: string }>();
  const { status, article } = useNewsArticle(slug);
  const neighbours = useNewsNeighbours(article);

  useEffect(() => {
    window.scroll({ top: 0, left: 0, behavior: "smooth" });
  }, [slug]);

  if (status === "loading") {
    return null;
  }
  // Only a lookup that completed without a match is a missing article; a failed one may be live.
  if (status === "error") {
    return (
      <Root className={`news-article`}>
        <MetaHelmet title={t("meta.news.title") || " "} />
        <NewsUnavailableMeta />
        <Page>
          <div className={"article-content"}>
            <div className={"article-container"}>
              <div className={"text-wrapper"}>
                <p
                  className={"text-wrapper-inner container"}
                  role="alert"
                  data-testid="news-article-load-error"
                >
                  {t("meta.news.load-error", undefined, "News could not be loaded. Please try again later.")}
                </p>
              </div>
            </div>
          </div>
        </Page>
      </Root>
    );
  }
  if (status !== "ready" || !article) {
    return <Redirect to="/404" />;
  }

  const slugWithHyphen = toArticleSlug(article.slug);
  const metaTitle = article.metaTitle ? article.metaTitle : " ";
  const metaOgImage = article.image?.fields?.file?.url;
  // The neighbour links are how crawlers move on from an article, so the snapshot waits for them.
  const isSnapshotReady = neighbours.status !== "loading";
  return (
    // The article body is CMS rich text whose <iframe> and <img> nodes carry no keys, so without a
    // key here React reconciles two structurally unrelated documents by position and swaps
    // attributes on the live nodes instead of recreating them — an <iframe> src swap adds a session
    // history entry, breaking Back, and leaves the previous embed playing. Keying on the slug makes
    // every article boundary a remount.
    <Root
      key={slugWithHyphen}
      className={`news-article`}
    >
      <MetaHelmet
        title={metaTitle}
        description={article.metaDescription ? article.metaDescription : " "}
        keywords={article.metaKeywords ? article.metaKeywords : " "}
        ogTitle={article.metaOgTitle ? article.metaOgTitle : " "}
        ogDescription={article.metaOgDescription ? article.metaOgDescription : " "}
        ogImage={metaOgImage ? metaOgImage : " "}
        ready={isSnapshotReady}
      />
      {/* Without the neighbour links a cached snapshot is a dead end for the crawler. */}
      {neighbours.status === "error" && <NewsUnavailableMeta />}
      <Page>
        <article
          className={`article-content ${article.cssClassName ? article.cssClassName : ""}`}
          data-testid="news-article"
        >
          <div className={"article-container"}>
            <div className={"header-wrapper"}>
              <div className={"top-head-wrapper container"}>
                <span className={"top-head"}>
                  <Link
                    to={NEWS_PATH}
                    className={"see-all"}
                    data-testid="news-see-all-top"
                  >
                    <i className={"fas"}>&#xf104;</i> {t("meta.news.article.seeAll")}
                  </Link>
                  <span className={"time"}>
                    {t("meta.news.article.header")} / {moment().format("MMM DD, YYYY")}
                  </span>
                </span>
              </div>
              {article.header && <h1 className={`header container`}>{article.header}</h1>}
              {article.date && (
                <div className={`date container`}>
                  {t("meta.news.article.written")} {moment(article.date).format("MMM DD, YYYY")}
                </div>
              )}
            </div>
            <div className={"image-wrapper"}>
              <div className={"image-wrapper-inner container"}>
                {article.image?.fields?.file && (
                  <img
                    src={article.image.fields.file.url}
                    alt={slugWithHyphen}
                  />
                )}
              </div>
            </div>
            <div className={"text-wrapper"}>
              <div className={"text-wrapper-inner container"}>
                {article.articleContent && renderContentAsComponent(article.articleContent, richTextOptions)}
              </div>
            </div>
            <NextPrevArticles
              older={neighbours.older}
              newer={neighbours.newer}
            />
          </div>
        </article>
      </Page>
    </Root>
  );
}

export default ArticleView;
