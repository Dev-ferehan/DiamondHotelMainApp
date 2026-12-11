import {
  createReorder,
  deleteInventoryItem,
  getDashboardAnalytics,
  getHousekeepingRooms,
  getInventoryItems,
  saveInventoryItem,
  updateHousekeepingRoom,
} from "../services/operationsService.js";

const sendOperationError = (res, error, label) => {
  console.error(`${label}:`, error);
  return res.status(error.statusCode || 500).json({
    success: false,
    message: error.statusCode ? error.message : `${label} failed.`,
  });
};

export const listInventoryController = async (req, res) => {
  try {
    const items = await getInventoryItems();
    if (req.user?.role !== "admin") {
      for (const item of items) delete item.unitPrice;
    }
    return res.status(200).json(items);
  } catch (error) {
    return sendOperationError(res, error, "Loading inventory");
  }
};

export const dashboardAnalyticsController = async (req, res) => {
  try {
    const analytics = await getDashboardAnalytics();
    if (req.user?.role !== "admin") {
      delete analytics.bookedValue;
      delete analytics.bookingValuesLast7Days;
    }
    return res.status(200).json(analytics);
  } catch (error) {
    return sendOperationError(res, error, "Loading dashboard analytics");
  }
};

export const saveInventoryController = async (req, res) => {
  try {
    const result = await saveInventoryItem(req.params.itemId, req.body);
    return res.status(req.params.itemId ? 200 : 201).json(result);
  } catch (error) {
    return sendOperationError(res, error, "Saving inventory item");
  }
};

export const deleteInventoryController = async (req, res) => {
  try {
    return res.status(200).json(await deleteInventoryItem(req.params.itemId));
  } catch (error) {
    return sendOperationError(res, error, "Deleting inventory item");
  }
};

export const reorderController = async (req, res) => {
  try {
    return res
      .status(201)
      .json(await createReorder(req.params.itemId, req.body.requestedQuantity));
  } catch (error) {
    return sendOperationError(res, error, "Creating reorder");
  }
};

export const listHousekeepingController = async (_req, res) => {
  try {
    return res.status(200).json(await getHousekeepingRooms());
  } catch (error) {
    return sendOperationError(res, error, "Loading housekeeping rooms");
  }
};

export const updateHousekeepingController = async (req, res) => {
  try {
    return res
      .status(200)
      .json(await updateHousekeepingRoom(req.params.roomId, req.body));
  } catch (error) {
    return sendOperationError(res, error, "Updating housekeeping room");
  }
};
