import express from "express";

import { getJudgeIdentity } from "../controller/judgeController.js";

import authMiddleware from "../middleware/authMiddleware.js";
import roleMiddleware from "../middleware/roleMiddleware.js";

const router = express.Router();

router.get(
  "/identity",
  authMiddleware,
  roleMiddleware("judge"),
  getJudgeIdentity
);

export default router;