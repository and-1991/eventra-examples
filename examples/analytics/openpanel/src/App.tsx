import { op } from "./lib/openpanel";
import { Plans } from "./components/Plans";
import { sendReleaseForms } from "./lib/release-forms";

export function App() {
  return (
    <main>
      <h1>Eventra + OpenPanel</h1>
      <Plans />
      <section>
        <h2>Other forms</h2>
        <button onClick={() => void op.track("openpanel_docs_opened", { from: "header" })}>Docs</button>
        {/* the call form of the script snippet; init and identify are not events */}
        <button onClick={() => window.op("track", "openpanel_contact_clicked", { channel: "chat" })}>Contact</button>
        <button onClick={() => window.op("identify", { profileId: "user_1" })}>Sign in</button>
        {/* array pattern, rest index, namespace, import * as, a tracker through `any` (cli 2.7.12) */}
        <button onClick={() => sendReleaseForms()}>CLI 2.7.12 forms</button>
      </section>
    </main>
  );
}
