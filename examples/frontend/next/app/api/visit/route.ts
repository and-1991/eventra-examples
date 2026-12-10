import { cookies } from "next/headers";
import { serverTracker } from "../../../lib/server-tracker";

// withRequest() reads the visitor's anonymous id (cookie eventra_aid) and links it to the user.
// In Next.js 15 cookies() returns a Promise: pass `await cookies()`. A Promise is not read, and since
// SDK 2.2.3 that prints a one-time warning.
export async function GET() {
  serverTracker.withRequest(await cookies(), "demo-user").track("next_with_request");
  // SDK 2.3.0: flush() tells how many events the API accepted and how many are still queued. It never rejects;
  // pending above 0 means the API could not be reached and a later flush sends them.
  const { delivered, pending } = await serverTracker.flush();
  return Response.json({ ok: true, delivered, pending });
}
