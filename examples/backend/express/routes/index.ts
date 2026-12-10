import { Router } from "express";
import { trackFeature } from "../services/tracker";
import { trackPatterns } from "../services/patterns";

const router = Router();

router.get("/", async (req, res) => {
  trackFeature("express_home");
  trackPatterns();
  res.send("OK");
});

router.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

export default router;
