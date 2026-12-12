
import mysql from "mysql2/promise";
import dotenv from "dotenv";

dotenv.config();

// Database configuration
const config = {
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: Number(process.env.DB_PORT),
};
// Create MySQL connection pool
export const pool = mysql.createPool(config);

// Keep compatibility with files importing db
export const db = pool;

// Test database connection
(async () => {
  try {
    const connection = await pool.getConnection();

    console.log("Database connected successfully!");

    connection.release();
  } catch (error) {
    console.error(
      "Failed to create database connection:",
      error.code,
      error.message,
      error
    );
  }
})();

// Validate SQL parameters
const ensureParam = (params) => {
  if (!Array.isArray(params)) {
    throw new Error("SQL parameters must be an array");
  }
};

// Execute SQL query
async function query(sql, params = []) {
  if (typeof sql !== "string" || sql.trim().length === 0) {
    throw new Error("SQL query must be a non-empty string");
  }

  ensureParam(params);

  const [rows] = await pool.execute(sql, params);

  return rows;
}

// Execute database transactions
export async function withTransaction(callback) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const execute = async (sql, params = []) => {
      const [result] = await connection.execute(sql, params);
      return result;
    };

    const result = await callback(execute);

    await connection.commit();

    return result;

  } catch (error) {
    await connection.rollback();
    throw error;

  } finally {
    connection.release();
  }
}

// Default export for existing imports
export default query;



