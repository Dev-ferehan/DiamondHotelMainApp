import query, { withTransaction } from "../config/db.config.js";

let inventorySchemaPromise;
const ensureInventorySchema = async () => {
  if (!inventorySchemaPromise) {
    inventorySchemaPromise = (async () => {
      await query(`CREATE TABLE IF NOT EXISTS inventory_categories (
        category_id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL UNIQUE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
      await query(`CREATE TABLE IF NOT EXISTS inventory_items (
        item_id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
        item_name VARCHAR(150) NOT NULL,
        category_id INT NOT NULL,
        image_url VARCHAR(500) DEFAULT NULL,
        quantity_in_stock INT NOT NULL DEFAULT 0,
        quantity_in_reorder INT NOT NULL DEFAULT 0,
        unit_price DECIMAL(10,2) DEFAULT NULL,
        supplier VARCHAR(150) DEFAULT NULL,
        last_updated TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        CONSTRAINT fk_inventory_category FOREIGN KEY (category_id) REFERENCES inventory_categories(category_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
      await query(`CREATE TABLE IF NOT EXISTS reorders (
        reorder_id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
        item_id INT NOT NULL,
        requested_quantity INT NOT NULL,
        notes TEXT DEFAULT NULL,
        status ENUM('Pending', 'Approved', 'Completed') NOT NULL DEFAULT 'Pending',
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT fk_reorder_item FOREIGN KEY (item_id) REFERENCES inventory_items(item_id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
    })().catch((error) => {
      inventorySchemaPromise = null;
      throw error;
    });
  }
  return inventorySchemaPromise;
};

let housekeepingSchemaPromise;
const ensureHousekeepingSchema = async () => {
  if (!housekeepingSchemaPromise) {
    housekeepingSchemaPromise = (async () => {
      const columns = await query(
        `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'rooms'`,
      );
      const existingColumns = new Set(
        columns.map((column) => column.COLUMN_NAME),
      );
      const requiredColumns = {
        floor: "VARCHAR(10) NOT NULL DEFAULT '1st'",
        housekeeping_status:
          "ENUM('Needs Cleaning', 'Cleaning in Progress', 'Ready') NOT NULL DEFAULT 'Needs Cleaning'",
        priority: "ENUM('High', 'Medium', 'Low') NOT NULL DEFAULT 'Low'",
        notes: "TEXT NULL",
      };
      for (const [column, definition] of Object.entries(requiredColumns)) {
        if (!existingColumns.has(column)) {
          await query(`ALTER TABLE rooms ADD COLUMN ${column} ${definition}`);
        }
      }
    })().catch((error) => {
      housekeepingSchemaPromise = null;
      throw error;
    });
  }
  return housekeepingSchemaPromise;
};

export const getInventoryItems = async () => {
  await ensureInventorySchema();
  return query(`SELECT i.item_id AS id, i.item_name AS name, i.image_url AS image,
      c.name AS category, i.quantity_in_stock AS stock,
      i.quantity_in_reorder AS reorder, i.unit_price AS unitPrice,
      i.supplier, i.last_updated AS lastUpdated,
      CASE WHEN i.quantity_in_stock = 0 THEN 'Out of Stock'
           WHEN i.quantity_in_stock <= i.quantity_in_reorder THEN 'Low'
           ELSE 'Available' END AS status
    FROM inventory_items i
    INNER JOIN inventory_categories c ON c.category_id = i.category_id
    ORDER BY i.last_updated DESC, i.item_id DESC`);
};

const validateInventoryData = (data) => {
  if (
    !data?.name?.trim() ||
    !data?.category?.trim() ||
    !Number.isInteger(Number(data.stock)) ||
    Number(data.stock) < 0 ||
    !Number.isInteger(Number(data.reorder)) ||
    Number(data.reorder) < 0
  ) {
    const error = new Error(
      "Name, category, stock, and reorder quantity are required.",
    );
    error.statusCode = 400;
    throw error;
  }
};

export const saveInventoryItem = async (itemId, data) => {
  validateInventoryData(data);
  await ensureInventorySchema();
  return withTransaction(async (execute) => {
    const categoryResult = await execute(
      `INSERT INTO inventory_categories (name) VALUES (?)
       ON DUPLICATE KEY UPDATE category_id = LAST_INSERT_ID(category_id)`,
      [data.category.trim()],
    );
    const categoryId = categoryResult.insertId;
    const values = [
      data.name.trim(),
      categoryId,
      data.image?.trim() || null,
      Number(data.stock),
      Number(data.reorder),
      data.unitPrice ? Number(data.unitPrice) : null,
      data.supplier?.trim() || null,
    ];

    if (itemId) {
      const result = await execute(
        `UPDATE inventory_items SET item_name = ?, category_id = ?, image_url = ?,
         quantity_in_stock = ?, quantity_in_reorder = ?, unit_price = ?, supplier = ?
         WHERE item_id = ?`,
        [...values, itemId],
      );
      if (result.affectedRows === 0) {
        const error = new Error("Inventory item not found.");
        error.statusCode = 404;
        throw error;
      }
      return { success: true, message: "Inventory item updated." };
    }

    await execute(
      `INSERT INTO inventory_items
       (item_name, category_id, image_url, quantity_in_stock, quantity_in_reorder, unit_price, supplier)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      values,
    );
    return { success: true, message: "Inventory item created." };
  });
};

export const deleteInventoryItem = async (itemId) => {
  await ensureInventorySchema();
  const result = await query("DELETE FROM inventory_items WHERE item_id = ?", [
    itemId,
  ]);
  if (result.affectedRows === 0) {
    const error = new Error("Inventory item not found.");
    error.statusCode = 404;
    throw error;
  }
  return { success: true, message: "Inventory item deleted." };
};

export const createReorder = async (itemId, requestedQuantity) => {
  await ensureInventorySchema();
  const quantity = Number(requestedQuantity);
  if (!Number.isInteger(quantity) || quantity <= 0) {
    const error = new Error(
      "Requested quantity must be a positive whole number.",
    );
    error.statusCode = 400;
    throw error;
  }
  const result = await query(
    "INSERT INTO reorders (item_id, requested_quantity) VALUES (?, ?)",
    [itemId, quantity],
  );
  return {
    success: true,
    reorderId: result.insertId,
    message: "Reorder request created.",
  };
};

export const getHousekeepingRooms = async () => {
  await ensureHousekeepingSchema();
  return query(`SELECT r.id AS room_id, r.room_number, r.floor, r.notes,
      r.housekeeping_status, r.priority, rt.room_type,
      COALESCE((SELECT b.status FROM bookings b
        WHERE b.room_id = r.id AND b.status IN ('Confirmed', 'Checked In')
        ORDER BY b.created_at DESC LIMIT 1), 'Vacant') AS reservation_status
    FROM rooms r
    INNER JOIN room_types rt ON rt.id = r.room_type_id
    ORDER BY r.room_number`);
};

export const updateHousekeepingRoom = async (roomId, data) => {
  await ensureHousekeepingSchema();
  const statuses = ["Needs Cleaning", "Cleaning in Progress", "Ready"];
  const priorities = ["High", "Medium", "Low"];
  if (
    !statuses.includes(data.housekeepingStatus) ||
    !priorities.includes(data.priority)
  ) {
    const error = new Error("Housekeeping status or priority is invalid.");
    error.statusCode = 400;
    throw error;
  }
  const result = await query(
    `UPDATE rooms SET housekeeping_status = ?, priority = ?, notes = ? WHERE id = ?`,
    [data.housekeepingStatus, data.priority, data.notes || null, roomId],
  );
  if (result.affectedRows === 0) {
    const error = new Error("Room not found.");
    error.statusCode = 404;
    throw error;
  }
  return { success: true, message: "Housekeeping room updated." };
};

export const getDashboardAnalytics = async () => {
  const [summaryRows, dailyRows] = await Promise.all([
    query(`SELECT
        SUM(CASE WHEN b.status = 'Checked In' THEN 1 ELSE 0 END) AS activeCheckIns,
        SUM(CASE WHEN b.status IN ('Confirmed', 'Checked In')
          AND bd.check_out >= CURDATE()
          AND bd.check_out < CURDATE() + INTERVAL 1 DAY THEN 1 ELSE 0 END) AS checkOutsToday,
        SUM(CASE WHEN b.created_at >= CURDATE() - INTERVAL 6 DAY
          AND b.created_at < CURDATE() + INTERVAL 1 DAY THEN 1 ELSE 0 END) AS newBookingsLast7Days,
        COALESCE(SUM(p.total_amount), 0) AS bookedValue
      FROM bookings b
      LEFT JOIN booking_details bd ON bd.booking_id = b.id
      LEFT JOIN payments p ON p.booking_id = b.id`),
    query(`SELECT DATE_FORMAT(DATE(b.created_at), '%Y-%m-%d') AS date,
        COALESCE(SUM(p.total_amount), 0) AS value
      FROM bookings b
      LEFT JOIN payments p ON p.booking_id = b.id
      WHERE b.created_at >= CURDATE() - INTERVAL 6 DAY
        AND b.created_at < CURDATE() + INTERVAL 1 DAY
      GROUP BY DATE_FORMAT(DATE(b.created_at), '%Y-%m-%d')
      ORDER BY DATE_FORMAT(DATE(b.created_at), '%Y-%m-%d')`),
  ]);

  const summary = summaryRows[0] || {};
  const dailyValues = new Map(
    dailyRows.map((row) => [row.date, Number(row.value || 0)]),
  );
  const bookingValuesLast7Days = Array.from({ length: 7 }, (_, index) => {
    const day = new Date();
    day.setHours(0, 0, 0, 0);
    day.setDate(day.getDate() - (6 - index));
    const date = [
      day.getFullYear(),
      String(day.getMonth() + 1).padStart(2, "0"),
      String(day.getDate()).padStart(2, "0"),
    ].join("-");
    return { date, value: dailyValues.get(date) || 0 };
  });

  return {
    activeCheckIns: Number(summary.activeCheckIns || 0),
    checkOutsToday: Number(summary.checkOutsToday || 0),
    newBookingsLast7Days: Number(summary.newBookingsLast7Days || 0),
    bookedValue: Number(summary.bookedValue || 0),
    bookingValuesLast7Days,
  };
};
