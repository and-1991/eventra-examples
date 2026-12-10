// gtag() is defined by the inline snippet in index.html, not by a package
declare function gtag(...args: unknown[]): void;
interface Window {
  gtag: (...args: unknown[]) => void;
  dataLayer: unknown[];
}
