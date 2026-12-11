import jwt from "jsonwebtoken";
import query from "../config/db.config.js";
const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  throw new Error("JWT SECRETE environment variable is required");
}
export const authenticatedUser = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    const error = new Error("Authentication required");
    error.statusCode = 401;
    throw error;
  }
  const token = authHeader.split(" ")[1];
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const rows = await query(
      "SELECT id, email, role, is_active FROM users WHERE id = ? LIMIT 1",
      [payload.id],
    );
    const account = rows[0];
    if (!account || Number(account.is_active) !== 1) {
      const error = new Error("Account is inactive or no longer exists.");
      error.statusCode = 401;
      throw error;
    }
    req.user = {
      id: account.id,
      email: account.email,
      role: String(account.role || "").toLowerCase(),
    };
    next();
  } catch (error) {
    const authenticationError = new Error("Authentication invalid or expired");
    authenticationError.statusCode = 401;
    throw authenticationError;
  }
};

export const authorizeRoles = (...allowedRoles) => {
  const normalizedRoles = allowedRoles.map((role) =>
    String(role).toLowerCase(),
  );

  return (req, res, next) => {
    if (!req.user) {
      const error = new Error("Authentication required");
      error.statusCode = 401;
      throw error;
    }
    if (!normalizedRoles.includes(req.user.role)) {
      const error = new Error(
        "You do not have permission to perform this action.",
      );
      error.statusCode = 403;
      throw error;
    }
    next();
  };
};

export const verifyAdmin = authorizeRoles("admin");
