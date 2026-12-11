import express from "express";
const installRoute = express.Router();
import installController from "../controllers/installController.js";
import {
  authenticatedUser,
  verifyAdmin,
} from "../middleware/authentication.js";

installRoute.get("/install", authenticatedUser, verifyAdmin, installController);

export default installRoute;
