import "./styles/NewsPage.scss";
import { Link } from "react-router-dom";
import { t } from "../i18n";
import { ArticleCard } from "./ArticleCard";
import { articleKey, NEWS_PATH, NewsNeighbours } from "./newsRepository";

/**
 * The older ("previous") and newer ("next") articles around the one being read, each list newest first.
 */
export function NextPrevArticles({ older, newer }: NewsNeighbours): JSX.Element {
  const articlePrevTitle: string = t("meta.news.article.prevTitle").replace("|total|", older.length.toString());
  const articleNextTitle: string = t("meta.news.article.nextTitle").replace("|total|", newer.length.toString());

  return (
    <div className={"next-prev-articles"}>
      <div className={"articles-group container"}>
        <div
          className={"previous-articles"}
          data-testid="news-previous-articles"
        >
          {older.length > 0 && <div className={"title"}>{articlePrevTitle}</div>}
          <div className={"articles_container"}>
            {older.map((item) => (
              <ArticleCard
                key={articleKey(item)}
                article={item}
              />
            ))}
          </div>
        </div>

        <div
          className={"next-articles"}
          data-testid="news-next-articles"
        >
          {newer.length > 0 && <div className={"title"}>{articleNextTitle}</div>}
          <div className={"articles_container"}>
            {newer.map((item) => (
              <ArticleCard
                key={articleKey(item)}
                article={item}
              />
            ))}
          </div>
        </div>
        <div className={"see-all-bottom"}>
          <Link
            to={NEWS_PATH}
            className={"see-all"}
            data-testid="news-see-all-bottom"
          >
            <i className={"fas"}>&#xf104;</i> {t("meta.news.article.seeAll")}
          </Link>
        </div>
      </div>
    </div>
  );
}

export default NextPrevArticles;
