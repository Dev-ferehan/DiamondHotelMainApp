import bcrypt from "bcrypt";
import query, { withTransaction } from "../config/db.config.js";

let accountSchemaPromise;
export const ensureAccountSchema = async () => {
  if (!accountSchemaPromise) {
    accountSchemaPromise = (async () => {
      await query(`CREATE TABLE IF NOT EXISTS users (
        id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
        full_name VARCHAR(100) NOT NULL,
        email VARCHAR(150) NOT NULL UNIQUE,
        password VARCHAR(255) NOT NULL,
        role ENUM('admin', 'receptionist', 'guest', 'housekeeper') NOT NULL DEFAULT 'guest',
        is_active TINYINT(1) NOT NULL DEFAULT 1
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
      const userColumns = await query(
        `SELECT COLUMN_NAME, COLUMN_TYPE FROM INFORMATION_SCHEMA.COLUMNS
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users'`,
      );
      const roleColumn = userColumns.find(
        (column) => column.COLUMN_NAME === "role",
      );
      if (
        !roleColumn?.COLUMN_TYPE?.includes("guest") ||
        !roleColumn?.COLUMN_TYPE?.includes("housekeeper")
      ) {
        await query(`ALTER TABLE users
          MODIFY role ENUM('admin', 'receptionist', 'guest', 'housekeeper')
            NOT NULL DEFAULT 'guest'`);
      }
      if (!userColumns.some((column) => column.COLUMN_NAME === "is_active")) {
        await query(
          "ALTER TABLE users ADD COLUMN is_active TINYINT(1) NOT NULL DEFAULT 1",
        );
      }

      await query(`CREATE TABLE IF NOT EXISTS staff_profiles (
        id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL UNIQUE,
        phone_number VARCHAR(30) NOT NULL,
        address VARCHAR(255) DEFAULT NULL,
        gender ENUM('Male', 'Female', 'Other') DEFAULT NULL,
        CONSTRAINT fk_staff_profiles_user
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
    })().catch((error) => {
      accountSchemaPromise = null;
      throw error;
    });
  }
  return accountSchemaPromise;
};

const validateIdentity = ({ fullName, email, phoneNumber }) => {
  if (
    typeof fullName !== "string" ||
    fullName.trim().length < 2 ||
    fullName.trim().length > 100 ||
    typeof email !== "string" ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
    typeof phoneNumber !== "string" ||
    phoneNumber.trim().length < 5 ||
    phoneNumber.trim().length > 30
  ) {
    const error = new Error(
      "Enter a valid full name, email, and phone number.",
    );
    error.statusCode = 400;
    throw error;
  }
};

const validatePassword = (password) => {
  if (
    typeof password !== "string" ||
    password.length < 8 ||
    password.length > 72
  ) {
    const error = new Error("Password must be between 8 and 72 characters.");
    error.statusCode = 400;
    throw error;
  }
};

const createUser = async ({
  fullName,
  email,
  password,
  role,
  phoneNumber,
  address,
}) => {
  validateIdentity({ fullName, email, phoneNumber });
  validatePassword(password);
  const passwordHash = await bcrypt.hash(password, 12);
  const userId = await withTransaction(async (execute) => {
    const result = await execute(
      `INSERT INTO users (full_name, email, password, role, is_active)
       VALUES (?, ?, ?, ?, 1)`,
      [fullName.trim(), email.trim().toLowerCase(), passwordHash, role],
    );
        return result.insertId;
  });
  return {
    id: userId,
    fullName: fullName.trim(),
    email: email.trim().toLowerCase(),
    role,
    phoneNumber: phoneNumber.trim(),
    address: address?.trim() || null,
  };
};

export const registerGuest = async (data) => {
  await ensureAccountSchema();
  if (typeof data?.address !== "string" || data.address.trim().length < 3) {
    const error = new Error("A valid address is required.");
    error.statusCode = 400;
    throw error;
  }
  const user = await createUser({ ...data, role: "guest" });
  return {
    success: true,
    message: "Your guest account has been created.",
    user,
    notification: {
      type: "welcome_email",
      to: user.email,
      subject: "Welcome to Diamond Hotel",
      status: "queued",
    },
  };
};

export const createStaffAccount = async (data) => {
  await ensureAccountSchema();
  const role = String(data.role || "receptionist").toLowerCase();
  if (!["receptionist", "housekeeper"].includes(role)) {
    const error = new Error("Staff role must be receptionist or housekeeper.");
    error.statusCode = 400;
    throw error;
  }
  return createUser({ ...data, role });
};

export const listStaffAccounts = async () => {
  await ensureAccountSchema();
  return query(
    `SELECT u.id, u.full_name AS fullName, u.email, u.role,
            u.is_active AS isActive, p.phone_number AS phoneNumber,
            p.address
     FROM users u
     LEFT JOIN staff_profiles p ON p.user_id = u.id
     WHERE u.role IN ('receptionist', 'housekeeper')
     ORDER BY u.full_name`,
  );
};

export const setStaffAccountActive = async (staffId, isActive) => {
  await ensureAccountSchema();
  const result = await query(
    `UPDATE users SET is_active = ?
     WHERE id = ? AND role IN ('receptionist', 'housekeeper')`,
    [isActive ? 1 : 0, staffId],
  );
  if (!result.affectedRows) {
    const error = new Error("Staff account not found.");
    error.statusCode = 404;
    throw error;
  }
  return { success: true, isActive: Boolean(isActive) };
};

export const updateStaffAccount = async (staffId, data) => {
  await ensureAccountSchema();
  const role = String(data.role || "receptionist").toLowerCase();
  validateIdentity(data);
  if (!["receptionist", "housekeeper"].includes(role)) {
    const error = new Error("Staff role must be receptionist or housekeeper.");
    error.statusCode = 400;
    throw error;
  }
  const result = await query(
    `UPDATE users u
     INNER JOIN staff_profiles p ON p.user_id = u.id
     SET u.full_name = ?, u.email = ?, u.role = ?, p.phone_number = ?, p.address = ?
     WHERE u.id = ? AND u.role IN ('receptionist', 'housekeeper')`,
    [
      data.fullName.trim(),
      data.email.trim().toLowerCase(),
      role,
      data.phoneNumber.trim(),
      data.address?.trim() || null,
      staffId,
    ],
  );
  if (!result.affectedRows) {
    const staff = await query(
      "SELECT id FROM users WHERE id = ? AND role IN ('receptionist', 'housekeeper')",
      [staffId],
    );
    if (!staff.length) {
      const error = new Error("Staff account not found.");
      error.statusCode = 404;
      throw error;
    }
  }
  return { success: true, message: "Staff account updated." };
};

export const deactivateStaffAccount = async (staffId) =>
  setStaffAccountActive(staffId, false);
