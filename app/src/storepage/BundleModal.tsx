import React from "react";
import Modal from "react-bootstrap/Modal";
import { t } from "../i18n";
import "./styles/BundleModal.scss";
import FormContainer from "../layout/FormContainer";
import { ListBundlesResponse, UserInfo } from "../http/protocol";
import BundleComponentLg from "./BundleComponentLg";

interface Props {
  show: boolean;
  hide: () => void;
  bundles: ListBundlesResponse;
  user: UserInfo;
  onClickBundle: (id: number) => void;
}

export class BundleModal extends React.Component<Props> {
  render() {
    const props = this.props;
    return (
      <Modal
        dialogClassName="info-modal"
        size="sm"
        aria-labelledby="contained-modal-title-vcenter"
        centered
        show={props.show}
        onHide={props.hide}
      >
        <Modal.Header>
          <div className="headerContainer">
            <span className="chooseScreenNameTitle">{t("store.bundles.bonusTitle")}</span>
          </div>
        </Modal.Header>
        <Modal.Body>
          <FormContainer style={{ padding: 0, width: "100%" }}>
            {this.props.bundles.items &&
              this.props.bundles.items.map((bundle, index) => {
                return (
                  <div
                    key={index}
                    className="space"
                  >
                    <BundleComponentLg
                      buttonText={t("store.bundles.bonusButtonText")}
                      onClick={() => {
                        this.props.onClickBundle(bundle.id === undefined ? -1 : bundle.id);
                      }}
                      key={index}
                      user={this.props.user}
                      bundle={bundle}
                    />
                  </div>
                );
              })}
          </FormContainer>
        </Modal.Body>
      </Modal>
    );
  }
}

export default BundleModal;
