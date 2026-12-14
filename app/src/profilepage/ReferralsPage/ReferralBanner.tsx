import { t } from "../../i18n";

interface ReferralBannerProps {
  bannerUrl: string | undefined;
}

export function ReferralBanner({ bannerUrl }: ReferralBannerProps) {
  return (
    <figure
      style={{ backgroundImage: bannerUrl ? `url(${bannerUrl})` : undefined }}
      className={`referrals-page__banner ${bannerUrl ? "" : "referrals-page__banner--no-image"}`}
    >
      <figcaption className="referrals-page__banner-caption">
        <p
          className="referrals-page__banner-caption-title"
          data-testid="referrals-title"
        >
          {t("referrals.page.title")}
        </p>
        <p
          className="referrals-page__banner-caption-sub-title"
          data-testid="referrals-subtitle"
        >
          {t("referrals.page.subtitle")}
        </p>
      </figcaption>
    </figure>
  );
}
