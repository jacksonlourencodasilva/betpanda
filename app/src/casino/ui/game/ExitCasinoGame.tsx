import * as React from "react";
import { RouteComponentProps, withRouter } from "react-router";
export class ExitCasinoGame extends React.Component<RouteComponentProps> {
  constructor(props: RouteComponentProps) {
    super(props);
  }

  componentDidMount(): void {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let p: any;
    if (window.parent?.parent) {
      p = window.parent.parent;
    } else if (window.parent) {
      p = window.parent;
    }
    p.postMessage({ action: "exitCasinoGame" }, "*");
    const isInIFrame = window.location !== window.parent.location;
    if (!isInIFrame) {
      this.props.history.push("/casino");
    }
  }

  render() {
    return <div></div>;
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default withRouter(ExitCasinoGame as any);
