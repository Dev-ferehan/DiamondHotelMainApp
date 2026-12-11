import query from "../config/db.config.js";
import bcrypt from "bcrypt";
import { ensureAccountSchema } from "./accountService.js";
export const checkEmailAndPassword = async (email, password) => {
  if (
    typeof email !== "string" ||
    typeof password !== "string" ||
    !email.trim() ||
    !password
  ) {
    return { success: false, message: "Invalid email/username or password." };
  }
  if (password.length > 72) {
    return { success: false, message: "Invalid email/username or password." };
  }

  try {
    await ensureAccountSchema();
    const UserQuery = `
          SELECT 
          u.id, 
        u.full_name, 
        u.email, 
        u.password, 
        u.role,
        u.is_active,
        sp.phone_number,
        sp.address,
        sp.gender
          FROM users u
          LEFT JOIN staff_profiles sp ON u.id = sp.user_id
          WHERE u.email = ?
        `;

    const rows = await query(UserQuery, [email.trim().toLowerCase()]);
    if (rows.length === 0) {
      return { success: false, message: "Invalid email/username or password." };
    }

    const user = rows[0];

    if (!user.is_active) {
      return { success: false, message: "This account is inactive." };
    }

    const isPasswordMatched = await bcrypt.compare(password, user.password);

    if (!isPasswordMatched) {
      return { success: false, message: "Invalid email or password." };
    }

    return {
      success: true,
      message: "Login successfully",
      user: {
        id: user.id,
        fullName: user.full_name,
        email: user.email,
        role: String(user.role).toLowerCase(),
        profile: {
          phoneNumber: user.phone_number || null,
          address: user.address || null,
          gender: user.gender || null,
        },
      },
    };
  } catch (error) {
    console.error("Database Login Error:", error);
    return { success: false, message: "Server error, please try again later." };
  }
};
