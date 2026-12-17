import express from "express";

import {
  registerForEvent,
  getMyRegistrations
} from "../controller/registrationController.js";

import authMiddleware from "../middleware/authMiddleware.js";
import roleMiddleware from "../middleware/roleMiddleware.js";

const router = express.Router();

// Register for an event
router.post(
  "/",
  authMiddleware,
  roleMiddleware("participant"),
  registerForEvent
);

// Get my registrations
router.get(
  "/my-registrations",
  authMiddleware,
  roleMiddleware("participant"),
  getMyRegistrations
);

export default router;