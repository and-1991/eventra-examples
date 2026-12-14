import { useEffect } from "react";
import { Links, Meta, Outlet, Scripts, ScrollRestoration } from "@remix-run/react";
import { trackClient } from "./lib/tracker.client";

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  // Sends the value of an `event="..."` attribute on click; the CLI reads the attribute statically.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const name = (e.target as HTMLElement).closest("[event]")?.getAttribute("event");
      if (name) trackClient(name);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);
  return <Outlet />;
}
