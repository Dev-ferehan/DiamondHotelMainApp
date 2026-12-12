import query, { withTransaction } from "../config/db.config.js";
import { createHash, randomBytes } from "node:crypto";
import QRCode from "qrcode";

const makeCheckInToken = () => randomBytes(32).toString("base64url");
// Store only the digest; the raw QR bearer token is returned once to staff/guest.
const hashCheckInToken = (token) =>
  createHash("sha256").update(token).digest("hex");
const checkInUrl = (token) =>
  `${process.env.PUBLIC_APP_URL || "http://localhost:5173"}/self-check-in/${encodeURIComponent(token)}`;
const makeCheckInQrDataUrl = (url) =>
  QRCode.toDataURL(url, {
    errorCorrectionLevel: "M",
    margin: 1,
    width: 256,
  });

let guestSchemaPromise;
const ensureGuestSchema = async () => {
  if (!guestSchemaPromise) {
    guestSchemaPromise = (async () => {
      const requiredColumns = {
        guests: {
          user_id: "INT NULL",
          id_number: "VARCHAR(100) NULL",
          gender: "VARCHAR(20) NULL",
          nationality: "VARCHAR(100) NULL",
        },
        guest_documents: {
          id_number: "VARCHAR(100) NULL",
          id_card_front: "VARCHAR(255) NULL",
          id_card_back: "VARCHAR(255) NULL",
        },
        booking_details: {
          guests_count: "INT NOT NULL DEFAULT 1",
        },
        bookings: {
          cancellation_reason: "TEXT NULL",
          cancelled_at: "DATETIME NULL",
          self_checkin_token_hash: "CHAR(64) NULL",
          checkin_id_photo_path: "VARCHAR(500) NULL",
          checked_in_at: "DATETIME NULL",
        },
      };

      for (const [table, definitions] of Object.entries(requiredColumns)) {
        const columns = await query(
          `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
           WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?`,
          [table],
        );
        const existingColumns = new Set(
          columns.map((column) => column.COLUMN_NAME),
        );
        for (const [column, definition] of Object.entries(definitions)) {
          if (!existingColumns.has(column)) {
            await query(
              `ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`,
            );
          }
        }
      }

      const guestUserIndexes = await query(
        `SELECT INDEX_NAME FROM INFORMATION_SCHEMA.STATISTICS
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'guests'
           AND COLUMN_NAME = 'user_id' AND NON_UNIQUE = 0`,
      );
      if (!guestUserIndexes.length) {
        await query(
          "ALTER TABLE guests ADD UNIQUE KEY uq_guests_user_id (user_id)",
        );
      }
      const guestUserForeignKeys = await query(
        `SELECT CONSTRAINT_NAME FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'guests'
           AND COLUMN_NAME = 'user_id' AND REFERENCED_TABLE_NAME = 'users'`,
      );
      if (!guestUserForeignKeys.length) {
        await query(`ALTER TABLE guests
          ADD CONSTRAINT fk_guests_user
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL`);
      }

      await query(
        `UPDATE guest_documents
         SET id_card_front = document_path
         WHERE id_card_front IS NULL AND document_path IS NOT NULL`,
      );
    })().catch((error) => {
      guestSchemaPromise = null;
      throw error;
    });
  }
  return guestSchemaPromise;
};

export const addGuestService = async (data) => {
  const {
    fullName,
    phone,
    email = null,
    bookingStatus = "Confirmed",
    gender,
    nationality,
    idType,
    idNumber,
    idAttachment = [],
    idCardFront,
    idCardBack,
    totalAmount,
    roomType,
    roomNumber,
    checkIn,
    checkOut,
    guestsCount = 1,
    paymentStatus = "Pending",
    paymentMethod = "Card",
    notes = null,
  } = data ?? {};

  if (
    !fullName?.trim() ||
    !phone?.trim() ||
    !gender ||
    !nationality?.trim() ||
    !idType ||
    !idNumber?.trim() ||
    !roomType ||
    !roomNumber?.trim() ||
    !checkIn ||
    !checkOut ||
    Number.isNaN(Date.parse(checkIn)) ||
    Number.isNaN(Date.parse(checkOut)) ||
    new Date(checkOut) <= new Date(checkIn) ||
    Number(guestsCount) < 1 ||
    !Number.isFinite(Number(totalAmount)) ||
    Number(totalAmount) <= 0
  ) {
    const error = new Error("Required guest and booking details are invalid.");
    error.statusCode = 400;
    throw error;
  }

  await ensureGuestSchema();

  return withTransaction(async (execute) => {
    const rooms = await execute(
      `SELECT r.id FROM rooms r
       INNER JOIN room_types rt ON rt.id = r.room_type_id
       WHERE r.room_number = ? AND rt.room_type = ?
       LIMIT 1 FOR UPDATE`,
      [roomNumber.trim(), roomType.trim()],
    );
    if (rooms.length === 0) {
      const error = new Error(
        "The selected room number and room type do not match.",
      );
      error.statusCode = 404;
      throw error;
    }

    const guestResult = await execute(
      `INSERT INTO guests (full_name, id_number, phone_number, email, gender, nationality)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        fullName.trim(),
        idNumber.trim(),
        phone.trim(),
        email?.trim() || null,
        gender,
        nationality.trim(),
      ],
    );
    const guestId = guestResult.insertId;
    const legacyAttachment = Array.isArray(idAttachment) ? idAttachment : [];
    const frontImage = idCardFront || legacyAttachment[0]?.image_url || null;
    const backImage = idCardBack || legacyAttachment[1]?.image_url || null;

    await execute(
      `INSERT INTO guest_documents
       (guest_id, id_type, id_number, document_path, id_card_front, id_card_back)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [guestId, idType, idNumber.trim(), frontImage, frontImage, backImage],
    );

    const bookingCode = `BK-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const checkInToken = makeCheckInToken();
    const bookingResult = await execute(
      `INSERT INTO bookings
       (booking_code, guest_id, room_id, status, self_checkin_token_hash)
       VALUES (?, ?, ?, ?, ?)`,
      [
        bookingCode,
        guestId,
        rooms[0].id,
        bookingStatus,
        hashCheckInToken(checkInToken),
      ],
    );
    const bookingId = bookingResult.insertId;

    await execute(
      `INSERT INTO booking_details (booking_id, check_in, check_out, guests_count, special_requests)
       VALUES (?, ?, ?, ?, ?)`,
      [bookingId, checkIn, checkOut, Number(guestsCount), notes],
    );
    await execute(
      `INSERT INTO payments (booking_id, total_amount, payment_status, payment_method)
       VALUES (?, ?, ?, ?)`,
      [bookingId, Number(totalAmount), paymentStatus, paymentMethod],
    );

    return {
      success: true,
      message: "Guest and booking created successfully.",
      guestId,
      bookingId,
      bookingCode,
      selfCheckInUrl: checkInUrl(checkInToken),
      selfCheckInQrDataUrl: await makeCheckInQrDataUrl(
        checkInUrl(checkInToken),
      ),
    };
  });
};

export const updateBookingService = async (bookingId, data) => {
  const {
    bookingStatus,
    checkIn,
    checkOut,
    guestsCount,
    notes = null,
    totalAmount,
    paymentStatus,
    paymentMethod,
  } = data ?? {};
  const bookingStatuses = [
    "Pending",
    "Confirmed",
    "Checked In",
    "Checked Out",
    "Cancelled",
  ];
  const paymentStatuses = ["Paid", "Pending", "Partially Paid"];
  const paymentMethods = ["Card", "Cash", "Bank Transfer"];
  if (
    !bookingId ||
    !bookingStatuses.includes(bookingStatus) ||
    !checkIn ||
    !checkOut ||
    Number.isNaN(Date.parse(checkIn)) ||
    Number.isNaN(Date.parse(checkOut)) ||
    new Date(checkOut) <= new Date(checkIn) ||
    Number(guestsCount) < 1 ||
    !Number.isFinite(Number(totalAmount)) ||
    Number(totalAmount) <= 0 ||
    !paymentStatuses.includes(paymentStatus) ||
    !paymentMethods.includes(paymentMethod)
  ) {
    const error = new Error("Booking details are invalid.");
    error.statusCode = 400;
    throw error;
  }

  await ensureGuestSchema();
  await ensurePublicReservationSchema();
  return withTransaction(async (execute) => {
    // Locking the booking makes the QR token single-use under concurrent scans.
    const bookings = await execute(
      "SELECT id, room_id FROM bookings WHERE id = ? FOR UPDATE",
      [bookingId],
    );
    if (bookings.length === 0) {
      const error = new Error("Booking not found.");
      error.statusCode = 404;
      throw error;
    }
    await execute("UPDATE bookings SET status = ? WHERE id = ?", [
      bookingStatus,
      bookingId,
    ]);
    await execute(
      `UPDATE booking_details
       SET check_in = ?, check_out = ?, guests_count = ?, special_requests = ?
       WHERE booking_id = ?`,
      [checkIn, checkOut, Number(guestsCount), notes, bookingId],
    );
    await execute(
      `UPDATE payments
       SET total_amount = ?, payment_status = ?, payment_method = ?
       WHERE booking_id = ?`,
      [Number(totalAmount), paymentStatus, paymentMethod, bookingId],
    );
    if (bookingStatus === "Cancelled") {
      await execute(
        `UPDATE bookings SET cancellation_reason = 'Cancelled by administrator',
         cancelled_at = CURRENT_TIMESTAMP WHERE id = ?`,
        [bookingId],
      );
      await execute("UPDATE rooms SET status = 'Available' WHERE id = ?", [
        bookings[0].room_id,
      ]);
      await execute(
        "UPDATE reservations SET status = 'cancelled' WHERE booking_id = ?",
        [bookingId],
      );
    } else if (bookingStatus === "Checked In") {
      await execute(
        `UPDATE bookings SET checked_in_at = CURRENT_TIMESTAMP,
         self_checkin_token_hash = NULL WHERE id = ?`,
        [bookingId],
      );
      await execute("UPDATE rooms SET status = 'Occupied' WHERE id = ?", [
        bookings[0].room_id,
      ]);
      await execute(
        "UPDATE reservations SET status = 'checked_in' WHERE booking_id = ?",
        [bookingId],
      );
    } else if (bookingStatus === "Checked Out") {
      await execute("UPDATE rooms SET status = 'Available' WHERE id = ?", [
        bookings[0].room_id,
      ]);
      await execute(
        "UPDATE reservations SET status = 'completed' WHERE booking_id = ?",
        [bookingId],
      );
    } else {
      await execute(
        `UPDATE reservations SET check_in = ?, check_out = ?, total_price = ?
         WHERE booking_id = ?`,
        [checkIn, checkOut, Number(totalAmount), bookingId],
      );
    }
    return { success: true, message: "Booking updated successfully." };
  });
};

export const updateBookingStatusService = async (bookingId, bookingStatus) => {
  const allowedStatuses = [
    "Pending",
    "Confirmed",
    "Checked In",
    "Checked Out",
    "Cancelled",
  ];
  if (!bookingId || !allowedStatuses.includes(bookingStatus)) {
    const error = new Error("Booking status is invalid.");
    error.statusCode = 400;
    throw error;
  }
  if (bookingStatus === "Cancelled") {
    return cancelBookingService(bookingId, "Cancelled by staff");
  }
  await ensurePublicReservationSchema();
  const result = await withTransaction(async (execute) => {
    const bookings = await execute(
      "SELECT room_id FROM bookings WHERE id = ? FOR UPDATE",
      [bookingId],
    );
    if (!bookings.length) return { affectedRows: 0 };
    await execute("UPDATE bookings SET status = ? WHERE id = ?", [
      bookingStatus,
      bookingId,
    ]);
    if (["Checked In", "Checked Out"].includes(bookingStatus)) {
      const roomStatus =
        bookingStatus === "Checked In" ? "Occupied" : "Available";
      await execute("UPDATE rooms SET status = ? WHERE id = ?", [
        roomStatus,
        bookings[0].room_id,
      ]);
    }
    if (bookingStatus === "Checked In") {
      await execute(
        `UPDATE bookings SET checked_in_at = CURRENT_TIMESTAMP,
         self_checkin_token_hash = NULL WHERE id = ?`,
        [bookingId],
      );
      await execute(
        "UPDATE reservations SET status = 'checked_in' WHERE booking_id = ?",
        [bookingId],
      );
    }
    if (bookingStatus === "Checked Out") {
      await execute(
        "UPDATE reservations SET status = 'completed' WHERE booking_id = ?",
        [bookingId],
      );
    }
    return { affectedRows: 1 };
  });
  if (result.affectedRows === 0) {
    const error = new Error("Booking not found.");
    error.statusCode = 404;
    throw error;
  }
  return { success: true, message: "Booking status updated successfully." };
};

export const cancelBookingService = async (
  bookingId,
  cancellationReason = "Cancelled by administrator",
) => {
  if (!bookingId) {
    const error = new Error("Booking ID is required.");
    error.statusCode = 400;
    throw error;
  }

  await ensureGuestSchema();
  await ensurePublicReservationSchema();
  return withTransaction(async (execute) => {
    const bookings = await execute(
      "SELECT id, room_id, status FROM bookings WHERE id = ? FOR UPDATE",
      [bookingId],
    );
    if (bookings.length === 0) {
      const error = new Error("Booking not found.");
      error.statusCode = 404;
      throw error;
    }

    await execute(
      `UPDATE bookings
       SET status = 'Cancelled', cancellation_reason = ?, cancelled_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [cancellationReason?.trim() || "Cancelled by administrator", bookingId],
    );
    await execute("UPDATE rooms SET status = 'Available' WHERE id = ?", [
      bookings[0].room_id,
    ]);
    await execute(
      "UPDATE reservations SET status = 'cancelled' WHERE booking_id = ?",
      [bookingId],
    );

    const selfCheckInUrl = checkInUrl(checkInToken);
    return {
      success: true,
      message: "Booking cancelled and room released successfully.",
      cancelledAt: new Date().toISOString(),
    };
  });
};

let publicReservationSchemaPromise;
const ensurePublicReservationSchema = async () => {
  if (!publicReservationSchemaPromise) {
    publicReservationSchemaPromise = (async () => {
      await query(`CREATE TABLE IF NOT EXISTS reservations (
      id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
      guest_id INT NOT NULL,
      booking_id BIGINT NULL,
      room_id INT NOT NULL,
      check_in DATETIME NOT NULL,
      check_out DATETIME NOT NULL,
      total_price DECIMAL(10,2) NOT NULL,
      status ENUM('pending', 'confirmed', 'checked_in', 'completed', 'cancelled') NOT NULL DEFAULT 'confirmed',
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_reservations_room_dates (room_id, check_in, check_out, status)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
      const columns = await query(
        `SELECT COLUMN_NAME, COLUMN_TYPE FROM INFORMATION_SCHEMA.COLUMNS
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'reservations'`,
      );
      if (!columns.some((column) => column.COLUMN_NAME === "booking_id")) {
        await query(
          "ALTER TABLE reservations ADD COLUMN booking_id BIGINT NULL",
        );
      }
      const statusColumn = columns.find(
        (column) => column.COLUMN_NAME === "status",
      );
      if (statusColumn && !statusColumn.COLUMN_TYPE.includes("checked_in")) {
        await query(
          `ALTER TABLE reservations MODIFY status
           ENUM('pending', 'confirmed', 'checked_in', 'completed', 'cancelled')
           NOT NULL DEFAULT 'confirmed'`,
        );
      }
      const reservationGuestForeignKeys = await query(
        `SELECT CONSTRAINT_NAME FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'reservations'
           AND COLUMN_NAME = 'guest_id' AND REFERENCED_TABLE_NAME = 'guests'`,
      );
      if (!reservationGuestForeignKeys.length) {
        const orphanedReservations = await query(
          `SELECT r.id FROM reservations r
           LEFT JOIN guests g ON g.id = r.guest_id
           WHERE g.id IS NULL LIMIT 1`,
        );
        if (!orphanedReservations.length) {
          await query(`ALTER TABLE reservations
            ADD CONSTRAINT fk_reservations_guest
            FOREIGN KEY (guest_id) REFERENCES guests(id) ON DELETE RESTRICT`);
        } else {
          console.warn(
            "Skipping reservations guest foreign key: existing reservation rows reference missing guest IDs.",
          );
        }
      }
    })().catch((error) => {
      publicReservationSchemaPromise = null;
      throw error;
    });
  }
  return publicReservationSchemaPromise;
};

export const createPublicReservationService = async (userId, data = {}) => {
  const roomId = Number(data.roomId ?? data.room_id);
  const checkIn = data.checkIn ?? data.check_in;
  const checkOut = data.checkOut ?? data.check_out;

  const guestsCount = Number(
    data.guestsCount ?? data.guests_count ?? 1
  );
// console.log("roomID---------------",roomId , "checkIN------------------",checkIn , "checkout----------",checkOut)
  // -----------------------------------------
  // 1. Validate request
  // -----------------------------------------
  if (
    !userId ||
    !Number.isInteger(roomId) ||
    !checkIn ||
    !checkOut ||
    Number.isNaN(Date.parse(checkIn)) ||
    Number.isNaN(Date.parse(checkOut)) ||
    new Date(checkOut) <= new Date(checkIn) ||
    !Number.isInteger(guestsCount) ||
    guestsCount < 1
  ) {
    const error = new Error(
      "Select a room and valid stay dates."
    );

    error.statusCode = 400;
    throw error;
  }

  await ensureGuestSchema();
  await ensurePublicReservationSchema();

  return withTransaction(async (execute) => {

    // =========================================
    // 2. Get logged-in user
    // =========================================
    const users = await execute(
      `
      SELECT
        id,
        full_name,
        email
      FROM users
      WHERE id = ?
        AND role = 'guest'
        AND is_active = 1
      LIMIT 1
      `,
      [userId]
    );

    if (!users.length) {
      const error = new Error(
        "A registered guest account is required."
      );

      error.statusCode = 403;
      throw error;
    }

    const user = users[0];

    // console.log("Logged-in user:", user);

    // =========================================
    // 3. Find guest by user_id
    // =========================================
    const linkedGuests = await execute(
      `
      SELECT
        id,
        full_name,
        email,
        phone_number
      FROM guests
      WHERE user_id = ?
      LIMIT 1
      FOR UPDATE
      `,
      [userId]
    );

    let guestId = null;

    // =========================================
    // 4. Guest already exists
    // =========================================
    if (linkedGuests.length > 0) {

      guestId = linkedGuests[0].id;

      // console.log(
      //   "Existing guest found. guestId:",
      //   guestId
      // );

    } else {

      // =========================================
      // 5. Try to find old/legacy guest
      //    whose user_id is NULL
      // =========================================
      const legacyGuests = await execute(
        `
        SELECT
          id,
          full_name,
          email,
          phone_number
        FROM guests
        WHERE email = ?
          AND user_id IS NULL
        LIMIT 1
        FOR UPDATE
        `,
        [user.email]
      );

      if (legacyGuests.length > 0) {

        // ---------------------------------------
        // Link old guest to logged-in user
        // ---------------------------------------
        guestId = legacyGuests[0].id;

        await execute(
          `
          UPDATE guests
          SET
            user_id = ?,
            full_name = ?,
            email = ?
          WHERE id = ?
          `,
          [
            userId,
            user.full_name,
            user.email,
            guestId
          ]
        );

        // console.log(
        //   "Legacy guest linked. guestId:",
        //   guestId
        // );

      } else {

        // =======================================
        // 6. No guest exists → create guest
        // =======================================
// console.log("userID",userId,"name", user,
//   user.email)
        const guestResult = await execute(
          `
          INSERT INTO guests
            (user_id, full_name, email)
          VALUES
            (?, ?, ?)
          `,
          [
            userId,
            user.full_name,
            user.email
          ]
        );

        guestId = guestResult.insertId;

        // console.log(
        //   "New guest created. guestId:",
        //   guestId
        // );
      }
    }

    // =========================================
    // 7. IMPORTANT SAFETY CHECK
    // =========================================
    if (!guestId) {
      const error = new Error(
        "Unable to create or find guest profile."
      );

      error.statusCode = 500;
      throw error;
    }

    // console.log(
    //   "FINAL guestId:",
    //   guestId
    // );

    // =========================================
    // 8. Check room
    // =========================================
    const roomRows = await execute(
      `
      SELECT
        r.id,
        r.status,
        rt.price_per_night,
        rt.max_guests
      FROM rooms r
      INNER JOIN room_types rt
        ON rt.id = r.room_type_id
      WHERE r.id = ?
      FOR UPDATE
      `,
      [roomId]
    );

    if (!roomRows.length) {
      const error = new Error(
        "Room not found."
      );

      error.statusCode = 404;
      throw error;
    }

    const room = roomRows[0];

    if (room.status === "Maintenance") {
      const error = new Error(
        "This room is not currently available."
      );

      error.statusCode = 409;
      throw error;
    }

    // =========================================
    // 9. Check guest capacity
    // =========================================
    if (
      guestsCount >
      Number(room.max_guests || 1)
    ) {
      const error = new Error(
        "Guest count exceeds this room's capacity."
      );

      error.statusCode = 400;
      throw error;
    }

    // =========================================
    // 10. Check reservation conflicts
    // =========================================
    const conflicts = await execute(
      `
      SELECT id
      FROM reservations
      WHERE room_id = ?
        AND status IN ('pending', 'confirmed')
        AND check_in < ?
        AND check_out > ?
      LIMIT 1
      `,
      [
        roomId,
        checkOut,
        checkIn
      ]
    );

    if (conflicts.length > 0) {
      const error = new Error(
        "This room is already booked for those dates."
      );

      error.statusCode = 409;
      throw error;
    }

    // =========================================
    // 11. Calculate total price
    // =========================================
    const nights = Math.ceil(
      (
        new Date(checkOut) -
        new Date(checkIn)
      ) / 86400000
    );

    const totalPrice =
      Number(room.price_per_night) * nights;

    // =========================================
    // 12. Create reservation
    // =========================================
    const reservationResult = await execute(
      `
      INSERT INTO reservations
        (
          guest_id,
          room_id,
          check_in,
          check_out,
          total_price,
          status
        )
      VALUES
        (?, ?, ?, ?, ?, 'confirmed')
      `,
      [
        guestId,
        roomId,
        checkIn,
        checkOut,
        totalPrice
      ]
    );

    // console.log(
    //   "Reservation created:",
    //   reservationResult.insertId
    // );

    // =========================================
    // 13. Create booking
    // =========================================
    const bookingCode =
      `BK-${Date.now()}-${Math.floor(
        1000 + Math.random() * 9000
      )}`;

    const checkInToken = makeCheckInToken();

    const selfCheckInUrl =
      checkInUrl(checkInToken);

    const bookingResult = await execute(
      `
      INSERT INTO bookings
        (
          booking_code,
          guest_id,
          room_id,
          status,
          self_checkin_token_hash
        )
      VALUES
        (?, ?, ?, 'Confirmed', ?)
      `,
      [
        bookingCode,
        guestId,
        roomId,
        hashCheckInToken(checkInToken)
      ]
    );

    const bookingId =
      bookingResult.insertId;

    // =========================================
    // 14. Connect reservation → booking
    // =========================================
    await execute(
      `
      UPDATE reservations
      SET booking_id = ?
      WHERE id = ?
      `,
      [
        bookingId,
        reservationResult.insertId
      ]
    );

    // =========================================
    // 15. Booking details
    // =========================================
    await execute(
      `
      INSERT INTO booking_details
        (
          booking_id,
          check_in,
          check_out,
          guests_count,
          special_requests
        )
      VALUES
        (?, ?, ?, ?, ?)
      `,
      [
        bookingId,
        checkIn,
        checkOut,
        guestsCount,
        data.notes || null
      ]
    );

    // =========================================
    // 16. Payment
    // =========================================
    await execute(
      `
      INSERT INTO payments
        (
          booking_id,
          total_amount,
          payment_status,
          payment_method
        )
      VALUES
        (?, ?, 'Pending', 'Card')
      `,
      [
        bookingId,
        totalPrice
      ]
    );

    // =========================================
    // 17. Return result
    // =========================================
    return {
      success: true,
      message: "Your reservation has been created.",

      guestId,

      reservationId:
        reservationResult.insertId,

      bookingId,

      bookingCode,

      totalPrice,

      selfCheckInUrl,

      selfCheckInQrDataUrl:
        await makeCheckInQrDataUrl(
          selfCheckInUrl
        )
    };
  });
};
export const createBookingSelfCheckInLink = async (bookingId) => {
  if (!Number.isInteger(Number(bookingId))) {
    const error = new Error("A valid booking ID is required.");
    error.statusCode = 400;
    throw error;
  }
  await ensureGuestSchema();
  const result = await withTransaction(async (execute) => {
    const bookings = await execute(
      "SELECT id, status FROM bookings WHERE id = ? FOR UPDATE",
      [bookingId],
    );
    if (!bookings.length) {
      const error = new Error("Booking not found.");
      error.statusCode = 404;
      throw error;
    }
    if (["Cancelled", "Checked Out"].includes(bookings[0].status)) {
      const error = new Error(
        "This booking is no longer eligible for check-in.",
      );
      error.statusCode = 409;
      throw error;
    }
    const token = makeCheckInToken();
    await execute(
      "UPDATE bookings SET self_checkin_token_hash = ? WHERE id = ?",
      [hashCheckInToken(token), bookingId],
    );
    return { success: true, selfCheckInUrl: checkInUrl(token) };
  });
  return {
    ...result,
    selfCheckInQrDataUrl: await makeCheckInQrDataUrl(result.selfCheckInUrl),
  };
};

export const getSelfCheckInBooking = async (token) => {
  if (!token || token.length > 200) {
    const error = new Error("This check-in link is invalid or expired.");
    error.statusCode = 404;
    throw error;
  }
  await ensureGuestSchema();
  const bookings = await query(
    `SELECT b.id AS booking_id, b.booking_code, b.status AS booking_status,
            g.full_name, r.room_number, rt.room_type,
            bd.check_in, bd.check_out, bd.guests_count
     FROM bookings b
     INNER JOIN guests g ON g.id = b.guest_id
     INNER JOIN rooms r ON r.id = b.room_id
     INNER JOIN room_types rt ON rt.id = r.room_type_id
     LEFT JOIN booking_details bd ON bd.booking_id = b.id
     WHERE b.self_checkin_token_hash = ? LIMIT 1`,
    [hashCheckInToken(token)],
  );
  if (!bookings.length) {
    const error = new Error("This check-in link is invalid or expired.");
    error.statusCode = 404;
    throw error;
  }
  return bookings[0];
};

export const completeSelfCheckIn = async (token, idPhotoPath) => {
  if (!token || token.length > 200 || !idPhotoPath) {
    const error = new Error("A valid check-in link and ID photo are required.");
    error.statusCode = 400;
    throw error;
  }
  await ensureGuestSchema();
  await ensurePublicReservationSchema();
  return withTransaction(async (execute) => {
    const bookings = await execute(
      `SELECT b.id, b.status, b.room_id, b.booking_code, g.full_name,
              r.room_number
       FROM bookings b
       INNER JOIN guests g ON g.id = b.guest_id
       INNER JOIN rooms r ON r.id = b.room_id
       WHERE b.self_checkin_token_hash = ? FOR UPDATE`,
      [hashCheckInToken(token)],
    );
    const booking = bookings[0];
    if (!booking) {
      const error = new Error("This check-in link is invalid or expired.");
      error.statusCode = 404;
      throw error;
    }
    if (booking.status !== "Confirmed") {
      const error = new Error(
        booking.status === "Checked In" ?
          "This booking has already been checked in."
        : "This booking is not eligible for self check-in.",
      );
      error.statusCode = 409;
      throw error;
    }

    await execute(
      `UPDATE bookings
       SET status = 'Checked In', checkin_id_photo_path = ?,
           checked_in_at = CURRENT_TIMESTAMP, self_checkin_token_hash = NULL
       WHERE id = ?`,
      [idPhotoPath, booking.id],
    );
    await execute("UPDATE rooms SET status = 'Occupied' WHERE id = ?", [
      booking.room_id,
    ]);
    await execute(
      "UPDATE reservations SET status = 'checked_in' WHERE booking_id = ?",
      [booking.id],
    );

    return {
      success: true,
      message: `Welcome to Diamond Hotel, ${booking.full_name}.`,
      bookingCode: booking.booking_code,
      roomNumber: booking.room_number,
      instructions:
        "Your room is ready. Please collect your key at the front desk.",
    };
  });
};

export const getGuestService = async () => {
  // console.log("get guest id:");
  // const guestID = 37;

  try {
    await ensureGuestSchema();
    const getGuestQuery = ` 
    SELECT 
    g.id AS guest_id,
    g.full_name, 
    COALESCE(
      (SELECT gd.id_number FROM guest_documents gd WHERE gd.guest_id = g.id LIMIT 1),
      g.id_number
    ) AS id_number,
    g.phone_number,
    g.gender, 
    g.email,
    g.nationality,
    
 
    (SELECT COALESCE(gd.id_card_front, gd.document_path)
     FROM guest_documents gd WHERE gd.guest_id = g.id LIMIT 1) AS id_card_front,
    (SELECT gd.id_card_back
     FROM guest_documents gd WHERE gd.guest_id = g.id LIMIT 1) AS id_card_back,

    -- Identity and booking guest count
    (SELECT gd.id_type FROM guest_documents gd WHERE gd.guest_id = g.id LIMIT 1) AS id_type,
    bd.guests_count,
    
    b.id AS booking_id,
    b.booking_code,
    b.status AS booking_status,
    b.created_at AS booking_created_at,
    b.cancellation_reason,
    b.cancelled_at,
    
    r.id AS room_id,
    r.room_number,
    rt.size_m2,
    rt.bed_type,
    rt.max_guests,
    rt.price_per_night,
    rt.room_type AS room_type_name,
    
    bd.check_in,
    bd.check_out,
    bd.special_requests AS notes,
    
    p.total_amount,
    p.payment_status,
    p.payment_method,

    (SELECT image_url FROM room_images WHERE room_id = r.id AND is_primary = 1 LIMIT 1) AS room_image

FROM bookings b
LEFT JOIN guests g ON b.guest_id = g.id
LEFT JOIN rooms r ON b.room_id = r.id
LEFT JOIN room_types rt ON r.room_type_id = rt.id
LEFT JOIN booking_details bd ON b.id = bd.booking_id
LEFT JOIN payments p ON b.id = p.booking_id
ORDER BY b.created_at DESC;
    `;

    const result = await query(getGuestQuery);
    // console.log("guest info", result);
    return result;
  } catch (err) {
    throw err;
  }
};
