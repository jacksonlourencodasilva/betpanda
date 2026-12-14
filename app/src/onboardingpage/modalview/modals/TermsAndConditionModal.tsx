import { useEffect, useState } from "react";
import { Modal } from "react-bootstrap";
import { useDispatch } from "react-redux";
import { fetchInfoPage } from "../../../contenful/ContentfulActions";
import { InfoPage } from "../../../contenful/types";
import { renderContentAsComponent } from "../../../contentutils";
import { LoginStatus } from "../../../http/Types";
import { t } from "../../../i18n";
import { getContainer } from "../../../ioc/IOCSetup";
import { DynamicContentView } from "../../../landingpage/pagesection/DynamicContentView";
import Title from "../../../layout/Title";
import { BrandButton } from "../../../ui/buttons/buttons";
import { richTextOptions } from "../../../utils/RichTextUtils";
import { isRedirectToVerifyPrincipal } from "../../../user/ui/utils";
import { termsAccepted, termsDeclined } from "../../../user/UserActions";
import { ModalProps, PATH } from "../UserModalController";
import { isHomeScreen, setModalPath } from "../utils";
import { KycFunctionType, KycStatus } from "../../../http/protocol";
import { useIsKycRequired } from "../../../core/kyc/useIsKycRequired";

const TermsAndConditionModal = ({ ...rest }: Partial<ModalProps>) => {
  const { history, user, location } = rest;
  const dispatch = useDispatch();
  const homeScreen = isHomeScreen();
  const [terms, setTerms] = useState<InfoPage | undefined>(undefined);
  const [termsLoading, setTermsLoading] = useState<boolean>(true);

  //only keeping this not to break unit tests
  const [contentful] = useState(() => {
    try {
      return getContainer().getContentfulClientService();
    } catch (_) {
      return undefined;
    }
  });

  const declineTerms = () => {
    dispatch(termsDeclined());
  };

  const acceptTerms = () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    dispatch(termsAccepted() as any);
  };

  // get terms, default language english
  useEffect(() => {
    if (contentful) {
      fetchInfoPage("terms", "en")
        .then((e: InfoPage[]) => {
          setTerms(e[0]);
          setTermsLoading(false);
        })
        .catch(() => {
          // Error being catch in ModalBoundary
          throw new Error("Unable to find page");
        });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch]);

  // Redirect to right modal based on auth process.
  const userStatus = user && user.status;
  const kycStatus = user && user.user?.kycStatus;
  const isRejected = (kycStatus as KycStatus | undefined) === KycStatus.REJECTED;
  const verifyEmailStatus = user && user.verifyEmailStatus;
  const userProgress = user && user.status === LoginStatus.IN_PROGRESS;

  // KYC requirement for registration (NOT_STARTED via hook)
  const { isRequired: registrationKycRequired, openKycModal } = useIsKycRequired(KycFunctionType.REGISTRATION);

  useEffect(() => {
    if (history && location) {
      const shouldShowKycModal = registrationKycRequired || isRejected;

      if (isRedirectToVerifyPrincipal(userStatus, verifyEmailStatus)) {
        if (location.search.includes(PATH.NEW_USER)) {
          setModalPath({ path: { type: PATH.VERIFY_EMAIL, modal: PATH.NEW_USER }, history });
        } else {
          setModalPath({ path: { type: PATH.VERIFY_EMAIL, modal: PATH.MODAL_TYPE }, history });
        }
      } else if (shouldShowKycModal) {
        openKycModal();
      } else if (userStatus !== LoginStatus.ACCEPT_TERMS_REQUIRED) {
        if (location.search.includes(PATH.NEW_USER)) {
          // Only redirect to success if verification and KYC are not required or already complete
          if (!isRedirectToVerifyPrincipal(userStatus, verifyEmailStatus) && !registrationKycRequired && !isRejected) {
            setModalPath({ path: { type: PATH.REGISTER_SUCCESS, modal: PATH.MODAL_TYPE }, history });
          }
        } else {
          if (!isRedirectToVerifyPrincipal(userStatus, verifyEmailStatus) && !registrationKycRequired && !isRejected) {
            setModalPath({ path: undefined, history });
          }
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, registrationKycRequired]);

  const newUser = location && location.search.includes(PATH.NEW_USER);

  if (termsLoading) {
    return null;
  }

  return (
    <div
      className={`modal-wrapper ${PATH.TERMS_CONDITION} ${!homeScreen ? "active" : null}`}
      data-testid={PATH.TERMS_CONDITION}
    >
      {!newUser && (
        <Modal.Header>
          <Title
            animate={true}
            title={t("acceptTermsPage.title")}
            subtitle={t("acceptTermsPage.subtitle")}
          />
        </Modal.Header>
      )}
      {!termsLoading && (
        <Modal.Body>
          <div className="modal-infoPageView terms">
            <div className="modal-infoPage-container-outer">
              <div className="modal-infoPage-container">{renderContentAsComponent(terms?.body, richTextOptions)}</div>
              <div className={`modal-infoAccordion`}>
                <DynamicContentView
                  dynamicContent={terms?.dynamicContent}
                  infoPageId={terms?.id}
                  loggedIn={false}
                />
              </div>
            </div>
          </div>
        </Modal.Body>
      )}
      <Modal.Footer>
        <BrandButton
          type={"button"}
          loading={userProgress}
          className={"btn btn-secondary xfull-width"}
          onClick={declineTerms}
        >
          {t("acceptTermsPage.button.decline")}
        </BrandButton>
        <BrandButton
          type={"submit"}
          loading={userProgress}
          className={"btn btn-cta xfull-width"}
          onClick={acceptTerms}
        >
          {t("acceptTermsPage.button.accept")}
        </BrandButton>
      </Modal.Footer>
    </div>
  );
};

export default TermsAndConditionModal;
