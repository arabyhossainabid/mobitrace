import { Router } from "express";
import { 
  initiateTransfer, 
  completeTransfer, 
  getMyTransfers 
} from "../controllers/transferController.js";
import { authenticateJWT } from "../middleware/auth.js";

const router = Router();

router.post("/initiate", authenticateJWT, initiateTransfer);
router.post("/complete", authenticateJWT, completeTransfer);
router.get("/my", authenticateJWT, getMyTransfers);

export default router;
