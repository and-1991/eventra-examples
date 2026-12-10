import { Router } from "express";
import { getUserAnalytics, makeUserTracker, recordExport, type Track } from "../lib/tracking";
import { sendReleaseForms } from "../lib/release-forms";

export const patterns = Router();

// POST /patterns/:id sends the pattern events
patterns.post("/:id", (req, res) => {
  // behind a type cast (2.7.10)
  const track = makeUserTracker(req.params.id) as Track;
  track("Cast Track Used");
  // handed to another function that names the event (2.7.10)
  recordExport(track, 120);
  // a member of the factory's result, typed by the interface (2.7.11)
  const analytics = getUserAnalytics(req.params.id);
  analytics.trackEvent("Hook Member Used");
  // array pattern, rest index, namespace, import * as, a tracker through `any` (cli 2.7.12)
  sendReleaseForms(req.params.id);
  res.sendStatus(204);
});
