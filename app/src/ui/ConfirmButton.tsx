import * as React from "react";
import { Alert, Modal } from "react-bootstrap";
import { t } from "../i18n";

interface State {
  show?: boolean;
  error?: string;
  inProgress?: boolean;
}
interface Props {
  id?: string;
  "data-testid"?: string;
  icon?: JSX.Element;
  errorText?: string;
  label?: string;
  confirmTitle?: string;
  confirmText?: string;
  customCancelText?: string;
  onConfirm: () => Promise<(() => void) | void> | undefined;
  onCancel?: () => void;
  className?: string;
}
export class ConfirmButton extends React.Component<Props, State> {
  _isMounted: boolean;

  constructor(props: Props) {
    super(props);
    this.state = { show: false, inProgress: false };
    this._isMounted = true;
  }
  componentWillUnmount() {
    this._isMounted = false;
  }
  shouldComponentUpdate(nextProps: Readonly<Props>): boolean {
    return nextProps.onConfirm == this.props.onConfirm;
  }

  cancel() {
    this.setState({ show: false, error: undefined });
    if (this.props.onCancel) {
      this.props.onCancel();
    }
  }
  doDelete(e: React.MouseEvent<HTMLElement>) {
    e.preventDefault();

    this.setState({ inProgress: true }, () => {
      if (this.props.onConfirm) {
        const promise = this.props.onConfirm();
        if (promise) {
          promise
            .then((closeCallback?: (() => void) | void) => {
              if (this._isMounted) {
                this.setState({ show: false, inProgress: false });
              }
              if (typeof closeCallback === "function") {
                setTimeout(() => closeCallback(), 50);
              }
            })
            .catch((err) => {
              this.setState({ show: true, error: err, inProgress: false });
            });
        }
      } else {
        this.setState({ inProgress: false });
      }
    });
  }

  getDeleteInfo(): boolean | JSX.Element {
    if (this.state.error != null) {
      return false;
    }
    return <span>{this.props.confirmText}</span>;
  }
  getDeleteError(): boolean | JSX.Element {
    if (this.state.error == null) {
      return false;
    }
    return <Alert variant="danger">{this.props.errorText}</Alert>;
  }
  getActions() {
    const testId = this.props["data-testid"];
    if (this.state.error != null) {
      return (
        <a
          className="btn btn-primary"
          onClick={this.cancel.bind(this)}
          data-testid={testId ? `${testId}-continue` : undefined}
        >
          {t("common.continue")}
        </a>
      );
    }
    return (
      <div className="modal-actions">
        {this.props.customCancelText && this.props.customCancelText.length > 0 ? (
          <button
            className="btn btn-secondary-popup"
            onClick={this.cancel.bind(this)}
            disabled={this.state.inProgress}
            data-testid={testId ? `${testId}-cancel` : undefined}
          >
            {this.props.customCancelText}
          </button>
        ) : (
          <button
            className="btn btn-secondary-popup"
            onClick={this.cancel.bind(this)}
            disabled={this.state.inProgress}
            data-testid={testId ? `${testId}-cancel` : undefined}
          >
            {t("common.cancel")}
          </button>
        )}
        <button
          className="btn btn-cta"
          onClick={this.doDelete.bind(this)}
          disabled={this.state.inProgress}
          data-testid={testId ? `${testId}-confirm` : undefined}
        >
          {this.getLabel()}
        </button>
      </div>
    );
  }
  getLabel() {
    if (this.props.label) {
      return this.props.label;
    }
    return "Delete";
  }
  render() {
    return [
      <a
        key={Math.random()}
        onClick={() => {
          this.setState({ show: true });
        }}
        id={this.props.id ? this.props.id : ""}
        className={this.props.className}
        data-testid={this.props["data-testid"]}
      >
        {this.props.icon && this.props.icon} {this.getLabel()}
      </a>,
      <Modal
        animation={false}
        key={Math.random()}
        show={this.state.show}
        onHide={this.cancel.bind(this)}
        aria-labelledby="contained-modal-title"
      >
        <Modal.Header closeButton>
          <Modal.Title id="contained-modal-title">{this.props.confirmTitle}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {this.getDeleteInfo()}
          {this.getDeleteError()}
        </Modal.Body>
        <Modal.Footer>{this.getActions()}</Modal.Footer>
      </Modal>,
    ];
  }
}
