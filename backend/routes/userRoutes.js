
import express from "express";

import authMiddleware from "../middleware/authMiddleware.js";
import roleMiddleware from "../middleware/roleMiddleware.js";

import {
  getMyProfile,
  updateMyProfile,
  createUser,
  getAllUsers
} from "../controller/userController.js";

const router = express.Router();

// Participant Profile
router.get(
  "/profile",
  authMiddleware,
  roleMiddleware("participant"),
  getMyProfile
);

router.put(
  "/profile",
  authMiddleware,
  roleMiddleware("participant"),
  updateMyProfile
);

// Admin User Management
router.post(
  "/create",
  authMiddleware,
  roleMiddleware("admin"),
  createUser
);

router.get(
  "/",
  authMiddleware,
  roleMiddleware("admin"),
  getAllUsers
);

export default router;
