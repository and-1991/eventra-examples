import { Eventra } from "@eventra_dev/eventra-sdk";

declare global {
  interface Window {
    desktop: { exportReport(format: string): Promise<{ ok: boolean }> };
  }
}

// Renderer: a Chromium window, so the SDK uses its browser mode (localStorage queue, anonymous id).
const rendererTracker = new Eventra({
  apiKey: "test", // mock key for the local mock server; a renderer key is public, use an SDK-only key
  endpoint: "http://localhost:4000/track",
  defaultProperties: { example: "electron", process: "renderer" },
});

rendererTracker.track("electron_window_opened");

document.getElementById("renderer")!.addEventListener("click", () => {
  rendererTracker.track("electron_renderer_click");
});

document.getElementById("main")!.addEventListener("click", () => {
  void window.desktop.exportReport("csv");
});
