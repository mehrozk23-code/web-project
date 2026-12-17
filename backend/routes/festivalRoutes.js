import express from "express";

import {
  getFestival,
  configureFestival,
  advanceClock
} from "../controller/festivalController.js";

import authMiddleware from "../middleware/authMiddleware.js";
import roleMiddleware from "../middleware/roleMiddleware.js";

const router = express.Router();

// Get festival details
router.get("/", getFestival);

// Configure festival (Admin only)
router.post(
  "/configure",
  authMiddleware,
  roleMiddleware("admin"),
  configureFestival
);

// Advance festival clock (Admin only)
router.put(
  "/advance-clock",
  authMiddleware,
  roleMiddleware("admin"),
  advanceClock
);

export default router;
