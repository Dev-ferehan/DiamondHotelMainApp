import query from "../config/db.config.js";

let messageSchemaPromise;
const ensureMessageSchema = async () => {
  if (!messageSchemaPromise) {
    messageSchemaPromise = (async () => {
      await query(`CREATE TABLE IF NOT EXISTS messages (
        id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
        sender_id INT NOT NULL,
        receiver_id INT NOT NULL,
        message TEXT NOT NULL,
        subject VARCHAR(255) DEFAULT NULL,
        is_read TINYINT(1) NOT NULL DEFAULT 0,
        status ENUM('unread', 'read') NOT NULL DEFAULT 'unread',
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT fk_messages_sender FOREIGN KEY (sender_id)
          REFERENCES users(id) ON DELETE CASCADE,
        CONSTRAINT fk_messages_receiver FOREIGN KEY (receiver_id)
          REFERENCES users(id) ON DELETE CASCADE,
        INDEX idx_messages_sender_receiver_created
          (sender_id, receiver_id, created_at),
        INDEX idx_messages_receiver_read (receiver_id, is_read)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);

      const columns = await query(
        `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'messages'`,
      );
      const columnNames = new Set(
        columns.map(({ COLUMN_NAME }) => COLUMN_NAME),
      );
      if (!columnNames.has("status")) {
        await query(
          "ALTER TABLE messages ADD COLUMN status ENUM('unread', 'read') NOT NULL DEFAULT 'unread'",
        );
        await query(
          "UPDATE messages SET status = IF(is_read = 1, 'read', 'unread')",
        );
      }
      if (!columnNames.has("subject")) {
        await query(
          "ALTER TABLE messages ADD COLUMN subject VARCHAR(255) DEFAULT NULL",
        );
      }
    })().catch((error) => {
      messageSchemaPromise = null;
      throw error;
    });
  }
  return messageSchemaPromise;
};

export const getConversationsService = async (currentUserId) => {
  await ensureMessageSchema();
  return query(
    `SELECT
       u.id AS user_id,
       u.full_name,
       latest.message AS last_message,
       latest.created_at AS last_message_time,
       COALESCE((
         SELECT COUNT(*) FROM messages unread
         WHERE unread.sender_id = u.id
           AND unread.receiver_id = ?
           AND unread.is_read = 0
       ), 0) AS unread_count
     FROM users u
     LEFT JOIN messages latest ON latest.id = (
       SELECT m.id
       FROM messages m
       WHERE (m.sender_id = ? AND m.receiver_id = u.id)
          OR (m.sender_id = u.id AND m.receiver_id = ?)
       ORDER BY m.created_at DESC, m.id DESC
       LIMIT 1
     )
     WHERE u.id <> ?
     ORDER BY latest.created_at IS NULL, latest.created_at DESC, u.full_name ASC`,
    [currentUserId, currentUserId, currentUserId, currentUserId],
  );
};

export const getMessagesBetweenUsersService = async (
  currentUserId,
  otherUserId,
) => {
  await ensureMessageSchema();
  await query(
    `UPDATE messages
     SET is_read = 1, status = 'read'
     WHERE sender_id = ? AND receiver_id = ? AND is_read = 0`,
    [otherUserId, currentUserId],
  );

  return query(
    `SELECT
       m.id,
       m.sender_id,
       sender.full_name AS sender_name,
       m.receiver_id,
       receiver.full_name AS receiver_name,
       m.message,
       m.message AS message_text,
       m.subject,
       m.is_read,
       IF(m.is_read = 1, 'read', 'unread') AS status,
       m.created_at
     FROM messages m
     INNER JOIN users sender ON sender.id = m.sender_id
     INNER JOIN users receiver ON receiver.id = m.receiver_id
     WHERE (m.sender_id = ? AND m.receiver_id = ?)
        OR (m.sender_id = ? AND m.receiver_id = ?)
     ORDER BY m.created_at ASC, m.id ASC`,
    [currentUserId, otherUserId, otherUserId, currentUserId],
  );
};

export const sendMessageService = async (senderId, receiverId, message) => {
  await ensureMessageSchema();
  const users = await query("SELECT id FROM users WHERE id IN (?, ?)", [
    senderId,
    receiverId,
  ]);
  if (users.length !== 2) {
    const error = new Error("The sender or recipient account was not found.");
    error.statusCode = 404;
    throw error;
  }

  const result = await query(
    `INSERT INTO messages (sender_id, receiver_id, message, is_read, status)
     VALUES (?, ?, ?, 0, 'unread')`,
    [senderId, receiverId, message],
  );
  const rows = await query(
    `SELECT
       m.id,
       m.sender_id,
       sender.full_name AS sender_name,
       m.receiver_id,
       receiver.full_name AS receiver_name,
       m.message,
       m.message AS message_text,
       m.subject,
       m.is_read,
       IF(m.is_read = 1, 'read', 'unread') AS status,
       m.created_at
     FROM messages m
     INNER JOIN users sender ON sender.id = m.sender_id
     INNER JOIN users receiver ON receiver.id = m.receiver_id
     WHERE m.id = ?`,
    [result.insertId],
  );
  return rows[0];
};

export const markMessageReadService = async (messageId, currentUserId) => {
  await ensureMessageSchema();
  const result = await query(
    `UPDATE messages
     SET is_read = 1, status = 'read'
     WHERE id = ? AND receiver_id = ?`,
    [messageId, currentUserId],
  );
  if (result.affectedRows === 0) {
    const rows = await query(
      "SELECT id FROM messages WHERE id = ? AND receiver_id = ?",
      [messageId, currentUserId],
    );
    if (rows.length === 0) {
      const error = new Error("Message not found.");
      error.statusCode = 404;
      throw error;
    }
  }
  return { success: true, message: "Message marked as read." };
};
