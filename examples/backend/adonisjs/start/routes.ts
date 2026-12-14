import router from "@adonisjs/core/services/router";
import { tracker } from "#services/tracker";

const ReportsController = () => import("#controllers/reports_controller");

router.get("/", async () => {
  tracker.track("adonis_home", { userId: "adonis_user" });
  return "OK";
});

router.post("/export", [ReportsController, "export"]);
