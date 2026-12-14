import React from "react";
import { GameListSection } from "../../contenful/types";
import "./styles/GameListSectionComponent.scss";
import { Link } from "react-router-dom";
import { t } from "../../i18n";
import { AppState, useAppSelector } from "../../RootReducer";
import { CategoryGames, getCategoryName } from "../../selectors/casino-selectors";
import { prettyUrl } from "../../utils/UrlUtils";
import ListOfGamePromo from "./ListOfGamePromo";
import { useSelector } from "react-redux";
import { FadeInImage } from "../../core/ui/molecules/FadeInImage/FadeInImage";

interface Props {
  section: GameListSection;
  mobile?: boolean;
  id?: string;
  hoverPlayButton?: boolean;
}

/**
 * The slug segment for a "See all" link pointing at a casino category.
 *
 * The casino route only serves a category URL whose slug one of that category's live lobby
 * names produces, and `categoryName` is free text an operator maintains in the CMS beside
 * the lobby — so the lobby's own name wins whenever the id resolves. An id the lobby cannot
 * resolve (a category since removed, or a landing page rendering before the lobby loads)
 * keeps the CMS-derived slug rather than dropping the link.
 *
 * @param categoryId - The lobby category id the CMS section points at
 * @param cmsCategoryName - The section's own name for that category
 */
const useCategorySlug = (categoryId?: number, cmsCategoryName?: string): string => {
  // Subscribe to the name rather than the category, so an unrelated field changing
  // on the category does not re-render every section that links to it.
  const lobbyCategoryName = useAppSelector((app) => getCategoryName(app, categoryId));

  return prettyUrl(lobbyCategoryName || cmsCategoryName || "");
};

/** The "See all" link markup, shared by both section components. */
const seeAllLink = (to: string): JSX.Element => (
  <Link
    to={to}
    className="see-all"
  >
    {t("gameListSection.seeAll")} <i className={"material-icons"}>chevron_right</i>
  </Link>
);

/**
 * The "See all" destination for a category section.
 *
 * The category route is the only one that resolves a category id — in the tab slot the same address
 * selects the default lobby instead, for every operator. An empty slug leaves a trailing slash,
 * which the casino route reads as a tab address and answers with the 404 page, so a category no
 * name can be derived for falls back to the operator's own link, or to no link.
 */
const renderSeeAll = (section: GameListSection, categorySlug: string): JSX.Element => {
  if (section.categoryId && categorySlug) {
    return seeAllLink(`/casino/category/${section.categoryId}/${categorySlug}`);
  }
  if (section.categoryLink) {
    return seeAllLink(section.categoryLink);
  }
  return <></>;
};

const GameListSectionComponent = (props: Props) => {
  const isMobile = useSelector((app: AppState) => app.settings.mobile);

  const categorySlug = useCategorySlug(props.section.categoryId, props.section.categoryName);

  const mobile = isMobile ? "mobile" : "desktop";
  const backgroundColor = props.section && props.section.backgroundColor ? props.section.backgroundColor : "";
  const promos = props.section.listOfGamePromo;
  const titleIcon = props.section.titleIcon && props.section.titleIcon;
  return (
    <div
      className={`gameListSection ${props.section.cssClassName ?? ""}`}
      style={{ backgroundColor: backgroundColor }}
    >
      <div className={`container`}>
        <div className="section-outer">
          <div className="title-wrapper">
            <div className={"title-text"}>
              <h4 className="title">
                {titleIcon && titleIcon?.fields && titleIcon?.fields?.file && (
                  <FadeInImage
                    src={`${titleIcon.fields.file.url}`}
                    className="icon"
                    alt={props.section.title || "section icon"}
                    width={titleIcon.fields.file.details?.image?.width}
                    height={titleIcon.fields.file.details?.image?.height}
                  />
                )}
                {props.section.title}
              </h4>
              {props.section.description && <h6>{props.section.description}</h6>}
            </div>
            {renderSeeAll(props.section, categorySlug)}
          </div>
          <div className={`inner-section ${mobile}`}>
            <ListOfGamePromo
              list={promos}
              listId={props.section._id}
              hoverPlayButton={props.hoverPlayButton}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
interface CatProps extends Props {
  categoryGames?: CategoryGames[];
}

export const CategoryGameListSectionComponent = (props: CatProps) => {
  const isMobile = useSelector((app: AppState) => app.settings.mobile);

  const categorySlug = useCategorySlug(props.section.categoryId, props.section.categoryName);

  const mobile = isMobile ? "mobile" : "desktop";
  const backgroundColor = props.section && props.section.backgroundColor ? props.section.backgroundColor : "";
  const promos = props.section.listOfGamePromo;
  return (
    <div
      className={`gameListSection  ${props.section.cssClassName ?? ""}`}
      style={{ backgroundColor: backgroundColor }}
    >
      <div className={`container`}>
        <div className="section-outer">
          <div className="title-wrapper">
            <div className={"title-text"}>
              <h4 className="title">{props.section.title}</h4>
              {props.section.description && <h6>{props.section.description}</h6>}
            </div>
            {renderSeeAll(props.section, categorySlug)}
          </div>
          <div className={`inner-section ${mobile}`}>
            <ListOfGamePromo
              list={promos}
              listId={props.section._id}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default GameListSectionComponent;
