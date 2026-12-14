// Runs the tracker the way React Native does, without a device: the SDK reads navigator.product.
Object.defineProperty(globalThis, "navigator", { value: { product: "ReactNative" }, configurable: true });

const { tracker, trackFeature, signIn, signOut } = await import("../src/tracker.ts");

trackFeature("rn_app_opened");
signIn("rn_user_42");
console.log("user after identify():", tracker.getUserId());
trackFeature("rn_export_pressed", { format: "csv" });
signOut();
console.log("user after reset():", tracker.getUserId());
const { delivered, pending } = await tracker.flush();
console.log(`Eventra flushed: ${delivered} delivered, ${pending} pending`);
