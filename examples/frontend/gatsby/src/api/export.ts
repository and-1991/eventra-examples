import type { GatsbyFunctionRequest, GatsbyFunctionResponse } from "gatsby";
import { tracker } from "../lib/tracker";

// Gatsby Functions run on Node (Express-style req/res). withRequest() reads the eventra_aid cookie the browser set.
export default async function handler(req: GatsbyFunctionRequest, res: GatsbyFunctionResponse) {
  tracker.withRequest(req, "gatsby_user").track("gatsby_function_export");
  const { delivered, pending } = await tracker.flush();
  res.json({ ok: true, delivered, pending });
}
