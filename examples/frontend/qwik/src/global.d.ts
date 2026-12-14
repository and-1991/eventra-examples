import "@builder.io/qwik";
declare module "@builder.io/qwik" {
  interface HTMLAttributes<E extends Element> {
    event?: string;
  }
}
