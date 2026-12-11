import {
  createStaffAccount,
  deactivateStaffAccount,
  listStaffAccounts,
  setStaffAccountActive,
  updateStaffAccount,
} from "../services/accountService.js";

const handleError = (res, error, message) => {
  console.error(message, error);
  return res
    .status(error.statusCode || (error.code === "ER_DUP_ENTRY" ? 409 : 500))
    .json({
      success: false,
      message:
        error.statusCode || error.code === "ER_DUP_ENTRY" ?
          error.code === "ER_DUP_ENTRY" ?
            "An account already exists for this email."
          : error.message
        : message,
    });
};

export const getStaffController = async (_req, res) => {
  try {
    return res
      .status(200)
      .json({ success: true, data: await listStaffAccounts() });
  } catch (error) {
    return handleError(res, error, "Unable to load staff accounts.");
  }
};

export const createStaffController = async (req, res) => {
  try {
    const user = await createStaffAccount(req.body || {});
    return res.status(201).json({ success: true, data: user });
  } catch (error) {
    return handleError(res, error, "Unable to create staff account.");
  }
};

export const updateStaffController = async (req, res) => {
  try {
    const result = await updateStaffAccount(
      Number(req.params.staffId),
      req.body || {},
    );
    return res.status(200).json(result);
  } catch (error) {
    return handleError(res, error, "Unable to update staff account.");
  }
};

export const updateStaffStatusController = async (req, res) => {
  try {
    const isActive = req.body?.isActive;
    if (typeof isActive !== "boolean") {
      return res
        .status(400)
        .json({ success: false, message: "isActive must be a boolean." });
    }
    const result = await setStaffAccountActive(
      Number(req.params.staffId),
      isActive,
    );
    return res.status(200).json(result);
  } catch (error) {
    return handleError(res, error, "Unable to update staff status.");
  }
};

export const deleteStaffController = async (req, res) => {
  try {
    return res
      .status(200)
      .json(await deactivateStaffAccount(Number(req.params.staffId)));
  } catch (error) {
    return handleError(res, error, "Unable to deactivate staff account.");
  }
};
