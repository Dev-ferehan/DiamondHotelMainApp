import express from "express";
const roomRoute = express.Router();
import {
  addRoomController,
  getRoomsTypeController,
  editRoomsController,
} from "../controllers/roomController.js";
import {
  authenticatedUser,
  authorizeRoles,
  verifyAdmin,
} from "../middleware/authentication.js";

roomRoute.post("/add-room", authenticatedUser, verifyAdmin, addRoomController);
roomRoute.get(
  "/get-rooms-type",
  authenticatedUser,
  authorizeRoles("admin", "receptionist"),
  getRoomsTypeController,
);
roomRoute.put(
  "/edit-room/:roomId",
  authenticatedUser,
  verifyAdmin,
  editRoomsController,
);
export default roomRoute;
