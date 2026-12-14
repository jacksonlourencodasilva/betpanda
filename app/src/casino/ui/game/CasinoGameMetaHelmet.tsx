import { CasinoGameInfo, CasinoStudio, Settings } from "../../../http/protocol";
import { t } from "../../../i18n";
import { CanonicalLinksType, CanonicalOverridesType, servedCanonicalLinks } from "../../../utils/canonicalLinks";
import MetaHelmet from "../../../utils/MetaHelmet";
import { CasinoGameHeadType, resolveCasinoGameSeo } from "../../casinoSeo";
import { casinoGameCanonicalPath } from "../../routing/casinoCanonical";
import { useCasinoGameSeo } from "../useCasinoGameSeo";

export interface CasinoGameMetaHelmetProps {
  game?: CasinoGameInfo;
  settings?: Settings;
  studios?: CasinoStudio[];
}

const buildDefaultHead = (game: CasinoGameInfo, settings?: Settings, studios?: CasinoStudio[]): CasinoGameHeadType => {
  const subtitle: string = game.name || "";
  const description: string =
    game.description || t("meta.casino.games.play", { gameName: subtitle, brandName: settings?.operatorName, interpolation: { escapeValue: false } }) || "";
  const studioName = studios?.find((studio: CasinoStudio) => studio.id === game.studioId)?.name;
  const keywords = `${game.name}, ${game.gameType}, ${studioName}, ${game.playForFun ? "Play for Fun" : ""}`;
  return {
    title: `${game.name} | ${settings?.operatorName}`,
    description,
    keywords,
    imageUrl: game.imageUrl,
  };
};

const buildGameLinks = (game: CasinoGameInfo, settings?: Settings, canonicalOverrides?: CanonicalOverridesType): CanonicalLinksType | undefined => {
  const path = casinoGameCanonicalPath(game);
  return path === undefined ? undefined : servedCanonicalLinks(path, settings, canonicalOverrides);
};

/**
 * The head of a game page, Originals included: the operator's admin SEO for the active locale, field by
 * field over the generated defaults, and the game's canonical with each locale's override applied.
 */
function CasinoGameMetaHelmet({ game, settings, studios }: CasinoGameMetaHelmetProps): JSX.Element {
  const { seo, ready } = useCasinoGameSeo(game?.id);
  if (!game) {
    return <div />;
  }
  const head = resolveCasinoGameSeo(seo, buildDefaultHead(game, settings, studios));
  return (
    <MetaHelmet
      title={head.title}
      description={head.description}
      keywords={head.keywords}
      ogTitle={head.title}
      ogDescription={head.description}
      ogImage={head.imageUrl}
      ready={ready}
      links={buildGameLinks(game, settings, seo?.canonicalOverrides)}
    />
  );
}

export default CasinoGameMetaHelmet;
