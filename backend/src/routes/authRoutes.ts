import { Router } from "express";
import { 
  register, 
  login, 
  getShops, 
  verifyShop 
} from "../controllers/authController.js";
import { authenticateJWT, authorizeRoles } from "../middleware/auth.js";

const router = Router();

router.post("/register", register);
router.post("/login", login);
router.get("/shops", getShops);
router.post("/shops/:id/verify", authenticateJWT, authorizeRoles(["admin"]), verifyShop);

export default router;
