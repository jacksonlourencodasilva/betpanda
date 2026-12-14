import * as React from "react";
import { withRouter } from "react-router";
import { RouteComponentProps } from "react-router-dom";
class ExitSports extends React.Component<RouteComponentProps> {
  componentDidMount(): void {
    window.parent.parent.postMessage({ action: "exitSportsbook" }, "*");
    try {
      const isInIFrame = window.location !== window.parent.location;
      if (!isInIFrame) {
        this.props.history?.push("/");
      }
    } catch (e) {
      e;
    }
  }

  render() {
    return <div></div>;
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default withRouter<RouteComponentProps, any>(ExitSports);
