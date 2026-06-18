import { Router } from "express";
import { 
  reportTheft, 
  getTheftReports, 
  exportGDReport,
  getFraudAlerts
} from "../controllers/reportController.js";
import { authenticateJWT, authorizeRoles } from "../middleware/auth.js";

const router = Router();

router.post("/stolen", authenticateJWT, reportTheft);
router.get("/stolen/all", getTheftReports);
router.get("/:id/export", authenticateJWT, exportGDReport);

// Admin exclusive AI fraud log scanning
router.get("/admin/fraud", authenticateJWT, authorizeRoles(["admin"]), getFraudAlerts);

export default router;
