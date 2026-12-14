import { useEffect, useRef } from "react";
import { useHistory } from "react-router-dom";
import { t } from "../../i18n";
import { setModalPath } from "../../onboardingpage/modalview/utils";
import { PATH } from "../../onboardingpage/modalview/UserModalController";

export function ReferralsInfo() {
  const toggleRef = useRef<HTMLInputElement>(null);
  const history = useHistory();

  useEffect(() => {
    const handleResize = () => {
      // Check if we're in mobile view $width-lg == 960px
      const isMobile = window.innerWidth < 960;

      if (isMobile && toggleRef.current) {
        // Always collapse when switching to mobile
        toggleRef.current.checked = false;
      }
    };

    // Add event listener for resize
    window.addEventListener("resize", handleResize);

    // Check initial state
    handleResize();

    // Cleanup
    return () => {
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  return (
    <aside
      className="referrals-page__info"
      data-testid="referrals-info"
    >
      <input
        ref={toggleRef}
        type="checkbox"
        id="referrals-info-toggle"
        className="referrals-page__info-toggle"
        aria-label="Toggle referrals info visibility"
        data-testid="referrals-info-toggle"
      />
      <label
        htmlFor="referrals-info-toggle"
        className="referrals-page__info-header"
        data-testid="referrals-info-header"
      >
        <h3 data-testid="referrals-info-title">{t("referrals.info.howItWorks")}</h3>
        <span
          className="referrals-page__info-arrow"
          aria-hidden="true"
          data-testid="referrals-info-arrow"
        ></span>
      </label>
      <div
        className="referrals-page__info-content"
        data-testid="referrals-info-content"
      >
        <ul
          className="referrals-page__info-list"
          data-testid="referrals-info-steps"
        >
          <li data-testid="referrals-info-step-1">
            <strong data-testid="referrals-info-step-1-title">{t("referrals.info.step1Title")}</strong>
            <p data-testid="referrals-info-step-1-description">{t("referrals.info.step1Description")}</p>
          </li>
          <li data-testid="referrals-info-step-2">
            <strong data-testid="referrals-info-step-2-title">{t("referrals.info.step2Title")}</strong>
            <p data-testid="referrals-info-step-2-description">{t("referrals.info.step2Description")}</p>
          </li>
          <li data-testid="referrals-info-step-3">
            <strong data-testid="referrals-info-step-3-title">{t("referrals.info.step3Title")}</strong>
            <p data-testid="referrals-info-step-3-description">{t("referrals.info.step3Description")}</p>
          </li>
          <li data-testid="referrals-info-step-4">
            <strong data-testid="referrals-info-step-4-title">{t("referrals.info.step4Title")}</strong>
            <p data-testid="referrals-info-step-4-description">{t("referrals.info.step4Description")}</p>
          </li>
        </ul>
        <button
          onClick={() => setModalPath({ path: { type: PATH.TERMS_OF_USE, modal: PATH.MODAL_TYPE }, history })}
          className="referrals-page__terms"
          role="button"
          data-testid="referrals-terms-link"
        >
          {t("referrals.info.termsLink")}
        </button>
      </div>
    </aside>
  );
}
