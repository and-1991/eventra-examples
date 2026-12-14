import type { Config, Context } from "@netlify/functions";
import { tracker } from "./tracker";

// Netlify Functions 2.0: a web Request in, a Response out.
export default async (req: Request, context: Context) => {
  const userId = context.cookies.get("uid") ?? "netlify_user";
  tracker.withUser(userId).track("netlify_function_hit", { properties: { geo: context.geo?.country?.code } });
  if (req.method === "POST") {
    tracker.withUser(userId).track("netlify_export_clicked");
  }
  const { delivered, pending } = await tracker.flush();
  return Response.json({ ok: true, delivered, pending });
};

export const config: Config = { path: "/api/track" };
