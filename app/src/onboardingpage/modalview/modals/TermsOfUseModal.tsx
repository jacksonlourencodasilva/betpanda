import { useRef } from "react";
import { useHistory } from "react-router";
import { Modal } from "react-bootstrap";
import { setModalPath, useClickOutside } from "../utils";
import ModalCloseBtn from "../ui/ModalCloseBtn";
import { t } from "../../../i18n";

export function TermsOfUseModal() {
  const termsOfUseModalRef = useRef(null);
  const history = useHistory();

  useClickOutside(termsOfUseModalRef, () => setModalPath({ path: undefined, history }));

  const handleClose = () => {
    setModalPath({ path: undefined, history });
  };

  return (
    <aside
      ref={termsOfUseModalRef}
      className="modal-wrapper terms-of-use-modal"
    >
      <ModalCloseBtn onClick={handleClose} />
      <section className="modal-container">
        <Modal.Header>
          <h1 className="terms-of-use-modal--heading">{t("referrals.terms.heading")}</h1>
        </Modal.Header>
        <section>
          <Modal.Body>
            <h2 className="terms-of-use-modal--title">{t("referrals.terms.title")}</h2>
            <p className="terms-of-use-modal--text">{t("referrals.terms.text")}</p>
          </Modal.Body>
        </section>
      </section>
    </aside>
  );
}
