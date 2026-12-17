
import express from "express";
import { getHomeData } from "../controller/homecontroller.js";

const router = express.Router();

router.get("/", getHomeData);

export default router;
