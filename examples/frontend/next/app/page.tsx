"use client";

import { useEffect } from "react";
import { trackNextClick, trackNextPageView } from "../lib/events";
import { Patterns } from "../lib/patterns";

export default function Page() {
  useEffect(() => {
    console.log("DOM ready");
    trackNextPageView();
    // server side: withRequest(await cookies(), userId), see app/api/visit/route.ts
    void fetch("/api/visit");
  }, []);

  return (
    <main style={{ padding: 40 }}>
      <h1>Next Eventra</h1>
      <Patterns />

      <button onClick={trackNextClick}>
        Click me
      </button>
    </main>
  );
}
