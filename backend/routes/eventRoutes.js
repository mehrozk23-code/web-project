import express from "express";

import {
  createEvent,
  getEvents,
  getEventByCode,
  getMyEvents,
  updateEvent,
  publishEvent,
  unpublishEvent,
  getAllEventsForAdmin
} from "../controller/eventController.js";

import authMiddleware from "../middleware/authMiddleware.js";
import roleMiddleware from "../middleware/roleMiddleware.js";

const router = express.Router();

// Public event routes
router.get("/", getEvents);
router.get("/code/:code", getEventByCode);

// Organizer routes
router.post(
  "/",
  authMiddleware,
  roleMiddleware("organizer"),
  createEvent
);

router.get(
  "/my-events",
  authMiddleware,
  roleMiddleware("organizer"),
  getMyEvents
);

router.get(
  "/admin/all",
  authMiddleware,
  roleMiddleware("admin"),
  getAllEventsForAdmin
);

router.put(
  "/:id",
  authMiddleware,
  roleMiddleware("organizer"),
  updateEvent
);

router.put(
  "/:id/publish",
  authMiddleware,
  roleMiddleware("organizer"),
  publishEvent
);

router.put(
  "/:id/unpublish",
  authMiddleware,
  roleMiddleware("organizer"),
  unpublishEvent
);

export default router;