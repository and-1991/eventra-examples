import * as React from "react";
import type { HeadFC, PageProps } from "gatsby";
import { Link } from "gatsby";
import { trackFeature } from "../lib/tracker";

const GATSBY_DYNAMIC_ATTR = "gatsby_dynamic_attr_click";

export default function IndexPage(_: PageProps) {
  const exportReport = async () => {
    trackFeature("gatsby_export_clicked");
    await fetch("/api/export", { method: "POST" });
  };

  return (
    <main style={{ padding: 40 }}>
      <h1>Gatsby Eventra</h1>
      <button onClick={exportReport}>Export (Gatsby Function)</button>
      <button event="gatsby_attr_click">JSX event attribute</button>
      <button event={GATSBY_DYNAMIC_ATTR}>Dynamic JSX event attribute</button>
      <p>
        <Link to="/about/">About</Link> (a client-side navigation sends gatsby_route_update)
      </p>
    </main>
  );
}

export const Head: HeadFC = () => <title>Gatsby Eventra</title>;
