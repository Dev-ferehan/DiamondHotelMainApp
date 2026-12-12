import {
  addRoomService,
  checkRoomExit,
  getRoomsType,
  editRoomService,
} from "../services/roomService.js";

export const addRoomController = async (req, res) => {
  const RoomExit = await checkRoomExit(req.body.room_number);
  if (RoomExit.status == 200) {
    res.status(200).json({
      message: RoomExit.message,
    });
  } else {
    // console.log("add room message controller 0000", req.body);
    const addRoomMessage = await addRoomService(req.body);
    // console.log(
    //   "add room message controller 0000",
    //   addRoomMessage.error,
    //   addRoomMessage.status,
    // );
    if (addRoomMessage.status == 200) {
      res.status(200).json({
        message: addRoomMessage.message,
      });
    } else {
      res.status(500).json({
        message: addRoomMessage.message,
      });
    }
  }
};

export const getRoomsTypeController = async (req, res) => {
  const roomsType = await getRoomsType();
  // console.log("rooms type controller",roomsType.rooms)
  if (roomsType.status == 200) {
    res.status(200).json({
      message: roomsType.message,
      rooms: roomsType.rooms,
    });
  } else {
    res.status(500).json({
      message: roomsType.message,
      rooms: roomsType.rooms,
    });
  }
};

export const editRoomsController = async (req, res) => {
  try {
    const { roomId } = req.params;
    const roomData = req.body;
    if (!roomId) {
      return res.status(400).json({
        success: false,
        message: "Room ID is required.",
      });
    }

    const result = await editRoomService(roomId, roomData);

    return res.status(200).json({
      success: true,
      message: result.message,
      data: result,
    });
  } catch (error) {
    console.error("Room update failed:", error);
    return res
      .status(error.statusCode || (error.code === "ER_DUP_ENTRY" ? 409 : 500))
      .json({
        success: false,
        message:
          error.code === "ER_DUP_ENTRY" ? "That room number is already in use."
          : error.statusCode ? error.message
          : "Unable to update room.",
      });
  }
};
