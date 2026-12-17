import express from "express";

import {
  getParticipantDashboard,
  getOrganizerDashboard,
  getAdminDashboard
} from "../controller/dashboardController.js";

import authMiddleware from "../middleware/authMiddleware.js";
import roleMiddleware from "../middleware/roleMiddleware.js";

const router = express.Router();

// Participant Dashboard
router.get(
  "/participant",
  authMiddleware,
  roleMiddleware("participant"),
  getParticipantDashboard
);

// Organizer Dashboard
router.get(
  "/organizer",
  authMiddleware,
  roleMiddleware("organizer"),
  getOrganizerDashboard
);

// Admin Dashboard
router.get(
  "/admin",
  authMiddleware,
  roleMiddleware("admin"),
  getAdminDashboard
);

export default router;