import { checkEmailAndPassword } from "../services/loginService.js";
import { registerGuest } from "../services/accountService.js";
import jwt from "jsonwebtoken";

export const loginController = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const result = await checkEmailAndPassword(email, password);
    if (!result.success) {
      return res.status(401).json({
        success: false,
        message: result.message,
      });
    }

    const JWT_SECRET = process.env.JWT_SECRET;
    const payload = {
      id: result.user.id,
      email: result.user.email,
      role: result.user.role,
    };
    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: "24h" });

    return res.status(200).json({
      success: true,
      message: result.message,
      user: result.user,
      token: token,
    });
  } catch (error) {
    console.error("Error in loginController:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error. Please try again later.",
    });
  }
};


export const registerController = async (req, res, next) => {
  try {
    const { fullName, email, password, phoneNumber, address } = req.body || {};
    console.log("Received registration data:", { fullName, email, password, phoneNumber, address }); // Debugging line
    const result = await registerGuest({
      fullName,
      email,
      password,
      phoneNumber,
      address,
    });
    const token = jwt.sign(
      { id: result.user.id, email: result.user.email, role: result.user.role },
      process.env.JWT_SECRET,
      { expiresIn: "24h" },
    );

    return res.status(201).json({
      success: true,
      message: result.message,
      user: result.user,
      token,
      notification: result.notification,
    });
  } catch (error) {
    console.error("Error in registerController:", error);
    return res
      .status(error.statusCode || (error.code === "ER_DUP_ENTRY" ? 409 : 500))
      .json({
        success: false,
        message:
          error.statusCode || error.code === "ER_DUP_ENTRY" ?
            error.code === "ER_DUP_ENTRY" ?
              "An account already exists for this email."
            : error.message
          : "Internal server error. Please try again later.",
      });
  }
};
