import { createApp } from "./app";
import { tracker } from "../services/tracker";

// setDefaultProperties() replaces the defaults given to the constructor, so the full set is passed (sdk 2.3.0).
tracker.setDefaultProperties({ example: "express", runtime: `node ${process.version}` });

const app = createApp();

app.listen(3000, () => {
  console.log("Express running on http://localhost:3000");
});

