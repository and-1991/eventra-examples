import { render } from "preact";
import { App } from "./App";
import { installEventAttributeListener } from "./hooks";

const root = document.getElementById("app")!;
installEventAttributeListener(root);
render(<App />, root);
