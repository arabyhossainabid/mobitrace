import { Router } from "express";
import authRoutes from "./authRoutes.js";
import deviceRoutes from "./deviceRoutes.js";
import transferRoutes from "./transferRoutes.js";
import reportRoutes from "./reportRoutes.js";

const router = Router();

router.use("/auth", authRoutes);
router.use("/devices", deviceRoutes);
router.use("/transfers", transferRoutes);
router.use("/reports", reportRoutes);

export default router;
