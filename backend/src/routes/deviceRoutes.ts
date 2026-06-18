import { Router } from "express";
import { 
  registerDevice, 
  searchIMEI, 
  getMyDevices, 
  getDeviceSearchLogs 
} from "../controllers/deviceController.js";
import { authenticateJWT } from "../middleware/auth.js";

const router = Router();

router.post("/register", authenticateJWT, registerDevice);
router.get("/search/:imei", searchIMEI);
router.get("/my", authenticateJWT, getMyDevices);
router.get("/:id/search-logs", authenticateJWT, getDeviceSearchLogs);

export default router;
