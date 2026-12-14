import * as React from "react";
export default class ExitPoker extends React.Component<Record<string, never>> {
  componentDidMount(): void {
    if (window && window.parent) {
      window.parent.location.pathname = "/";
    }
  }

  render() {
    return null;
  }
}
