import { Component } from "react";

export default class RouteErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (this.state.failed) {
      return <main className="route-loading">
        <h1>This page could not be loaded</h1>
        <p>Your browser can try loading the page again.</p>
        <button onClick={() => window.location.reload()}>Reload page</button>
      </main>;
    }
    return this.props.children;
  }
}
