import Modal from "react-bootstrap/Modal";
import { t } from "../../i18n";
import logo from "./assets/legendz-logo.svg";
import hero from "./assets/legendz-us-hero.png";
import "./LegendzUsRedirectModal.scss";

// This is a stopgap solution to enable legendz redirect modal. This must be reimplemented with a long-term solution.
const LEGENDZ_URL = "https://legendz.com";
const SOCIAL_LINKS = {
  kick: "https://kick.com/LegendzCasinoIO",
  x: "https://x.com/LegendzCasinoIO",
  instagram: "https://www.instagram.com/legendzcasino.io",
};

export const LegendzUsRedirectModal = () => (
  <Modal
    show
    backdrop
    keyboard={false}
    centered
    dialogClassName="legendz-us-modal"
    contentClassName="legendz-us-modal__content"
    backdropClassName="legendz-us-modal-backdrop"
  >
    <Modal.Body className="legendz-us-modal__body">
      <img
        src={logo}
        alt={t("legendz.us-redirect.logo-alt", {}, "Legendz Casino & Sportsbook")}
        className="legendz-us-modal__logo"
      />

      <img
        src={hero}
        alt={t("legendz.us-redirect.hero-alt", {}, "Legendz US")}
        className="legendz-us-modal__hero"
      />

      <h2 className="legendz-us-modal__title">{t("legendz.us-redirect.title", {}, "Legendz.io cannot accept customers from United States")}</h2>

      <p className="legendz-us-modal__subtitle">
        {t("legendz.us-redirect.subtitle-prefix", {}, "However you are welcome to join")}{" "}
        <a
          href={LEGENDZ_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="legendz-us-modal__subtitle-link"
        >
          Legendz.com
        </a>
      </p>

      <a
        href={LEGENDZ_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="legendz-us-modal__cta"
      >
        {t("legendz.us-redirect.cta", {}, "Start Playing on Legendz.com")}
      </a>

      <div className="legendz-us-modal__socials">
        <a
          href={SOCIAL_LINKS.kick}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Kick"
          className="legendz-us-modal__social-link"
        >
          <svg
            viewBox="0 0 20 20"
            fill="currentColor"
            width="20"
            height="20"
            aria-hidden="true"
          >
            <path
              fillRule="evenodd"
              clipRule="evenodd"
              d="M2.5 1.66663H8.12745V5.36527H9.99964V3.51564H11.8725V1.66663H17.5V7.22584H15.6271V9.07547H13.7549V10.9244H15.6271V12.7741H17.5V18.3333H11.8726V16.4837H9.99971V14.6347H8.12749V18.3333H2.5V1.66663Z"
            />
          </svg>
        </a>
        <a
          href={SOCIAL_LINKS.x}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="X"
          className="legendz-us-modal__social-link"
        >
          <svg
            viewBox="0 0 20 20"
            fill="currentColor"
            width="20"
            height="20"
            aria-hidden="true"
          >
            <path d="M11.5856 8.72382L17.7901 1.66663H16.3198L10.9324 7.79429L6.62951 1.66663H1.66663L8.17346 10.9327L1.66663 18.3333H3.13699L8.82622 11.8623L13.3704 18.3333H18.3333L11.5852 8.72382H11.5856ZM9.57169 11.0144L8.91242 10.0917L3.66678 2.74969H5.92517L10.1585 8.67491L10.8177 9.59761L16.3205 17.2995H14.0621L9.57169 11.0147V11.0144Z" />
          </svg>
        </a>
        <a
          href={SOCIAL_LINKS.instagram}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Instagram"
          className="legendz-us-modal__social-link"
        >
          <svg
            viewBox="0 0 20 20"
            fill="currentColor"
            width="20"
            height="20"
            aria-hidden="true"
          >
            <path d="M10.0048 3.16757C12.2327 3.16757 12.4965 3.17734 13.3727 3.21641C14.187 3.25222 14.6267 3.38897 14.9198 3.50292C15.3074 3.65269 15.5875 3.83502 15.8774 4.12479C16.1706 4.41781 16.3497 4.69456 16.4995 5.08201C16.6135 5.37503 16.7503 5.81783 16.7862 6.62853C16.8252 7.50761 16.835 7.77133 16.835 9.99508C16.835 12.2221 16.8252 12.4858 16.7862 13.3616C16.7503 14.1756 16.6135 14.6151 16.4995 14.9081C16.3497 15.2956 16.1673 15.5756 15.8774 15.8654C15.5843 16.1584 15.3074 16.3375 14.9198 16.4872C14.6267 16.6012 14.1837 16.7379 13.3727 16.7737C12.4933 16.8128 12.2295 16.8226 10.0048 16.8226C7.77698 16.8226 7.51315 16.8128 6.63699 16.7737C5.82271 16.7379 5.383 16.6012 5.08986 16.4872C4.70226 16.3375 4.42215 16.1551 4.13226 15.8654C3.83912 15.5723 3.65998 15.2956 3.51015 14.9081C3.39615 14.6151 3.25936 14.1723 3.22353 13.3616C3.18444 12.4825 3.17467 12.2188 3.17467 9.99508C3.17467 7.76808 3.18444 7.50435 3.22353 6.62853C3.25936 5.81457 3.39615 5.37503 3.51015 5.08201C3.65998 4.69456 3.84238 4.41456 4.13226 4.12479C4.4254 3.83176 4.70226 3.65269 5.08986 3.50292C5.383 3.38897 5.82596 3.25222 6.63699 3.21641C7.51315 3.17734 7.77698 3.16757 10.0048 3.16757ZM10.0048 1.66663C7.74115 1.66663 7.45778 1.67639 6.56859 1.71546C5.68265 1.75453 5.07357 1.89779 4.54592 2.10291C3.99546 2.31779 3.5297 2.60105 3.06719 3.06664C2.60142 3.52897 2.31805 3.99455 2.10308 4.54154C1.89788 5.07224 1.75457 5.67783 1.71548 6.56342C1.6764 7.45552 1.66663 7.73878 1.66663 10.0016C1.66663 12.2644 1.6764 12.5477 1.71548 13.4365C1.75457 14.3221 1.89788 14.9309 2.10308 15.4584C2.31805 16.0086 2.60142 16.4742 3.06719 16.9365C3.5297 17.3989 3.99546 17.6854 4.54266 17.897C5.07357 18.1021 5.67939 18.2454 6.56533 18.2845C7.45452 18.3235 7.73789 18.3333 10.0016 18.3333C12.2653 18.3333 12.5487 18.3235 13.4378 18.2845C14.3238 18.2454 14.9329 18.1021 15.4605 17.897C16.0077 17.6854 16.4735 17.3989 16.936 16.9365C17.3985 16.4742 17.6851 16.0086 17.8968 15.4616C18.102 14.9309 18.2453 14.3253 18.2844 13.4398C18.3235 12.5509 18.3333 12.2677 18.3333 10.0048C18.3333 7.74203 18.3235 7.45877 18.2844 6.56993C18.2453 5.68434 18.102 5.07549 17.8968 4.54805C17.6916 3.99455 17.4083 3.52897 16.9425 3.06664C16.48 2.60431 16.0142 2.31779 15.467 2.10616C14.9361 1.90105 14.3303 1.75779 13.4444 1.71872C12.5519 1.67639 12.2685 1.66663 10.0048 1.66663Z" />
            <path d="M10.0048 5.72015C7.64018 5.72015 5.72174 7.63784 5.72174 10.0016C5.72174 12.3653 7.64018 14.283 10.0048 14.283C12.3695 14.283 14.288 12.3653 14.288 10.0016C14.288 7.63784 12.3695 5.72015 10.0048 5.72015ZM10.0048 12.7788C8.47074 12.7788 7.22652 11.5351 7.22652 10.0016C7.22652 8.46808 8.47074 7.22435 10.0048 7.22435C11.5389 7.22435 12.7832 8.46808 12.7832 10.0016C12.7832 11.5351 11.5389 12.7788 10.0048 12.7788Z" />
            <path d="M15.4573 5.55082C15.4573 6.10431 15.0078 6.55036 14.4573 6.55036C13.9036 6.55036 13.4574 6.10105 13.4574 5.55082C13.4574 4.99732 13.9069 4.55127 14.4573 4.55127C15.0078 4.55127 15.4573 5.00058 15.4573 5.55082Z" />
          </svg>
        </a>
      </div>
    </Modal.Body>
  </Modal>
);
