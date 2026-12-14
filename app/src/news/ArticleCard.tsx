import { Link } from "react-router-dom";
import moment from "moment";
import { NEWS_PATH, NewsArticleRecord, toArticleSlug } from "./newsRepository";

export interface NewsArticleProps {
  article: NewsArticleRecord;
}

/** A linked thumbnail, date and header for one article, as shown in the news list and among neighbours. */
export function ArticleCard({ article }: NewsArticleProps): JSX.Element {
  const slugWithHyphen = toArticleSlug(article.slug);
  const imageUrl = article.image?.fields?.file?.url;
  return (
    <Link
      to={`${NEWS_PATH}/${slugWithHyphen}`}
      className={`article ${article.cssClassName ? article.cssClassName : ""}`}
      data-testid="news-article-card"
    >
      <div className={"thumbnail-wrapper"}>
        <span className={"inner-wrapper"}>
          {imageUrl && (
            <img
              src={imageUrl}
              alt={slugWithHyphen}
            />
          )}
        </span>
      </div>
      {article.date && <div className={"date"}>{moment(article.date).format("MMM DD, YYYY")}</div>}
      {article.header && <div className={"header"}>{article.header}</div>}
    </Link>
  );
}

export default ArticleCard;
