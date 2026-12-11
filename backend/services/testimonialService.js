import query from "../config/db.config.js";

let testimonialSchemaPromise;
const ensureTestimonialsSchema = async () => {
  if (!testimonialSchemaPromise) {
    testimonialSchemaPromise = query(`CREATE TABLE IF NOT EXISTS testimonials (
      id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
      guest_name VARCHAR(100) NOT NULL,
      rating TINYINT UNSIGNED NOT NULL,
      comment TEXT NOT NULL,
      status ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_testimonials_status_created (status, created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`).catch((error) => {
      testimonialSchemaPromise = null;
      throw error;
    });
  }
  return testimonialSchemaPromise;
};

export const submitTestimonial = async ({
  guestName,
  rating,
  comment,
} = {}) => {
  const numericRating = Number(rating);
  if (
    typeof guestName !== "string" ||
    guestName.trim().length < 2 ||
    guestName.trim().length > 100 ||
    !Number.isInteger(numericRating) ||
    numericRating < 1 ||
    numericRating > 5 ||
    typeof comment !== "string" ||
    comment.trim().length < 3 ||
    comment.trim().length > 3000
  ) {
    const error = new Error("Enter your name, a 1-5 rating, and a comment.");
    error.statusCode = 400;
    throw error;
  }
  await ensureTestimonialsSchema();
  const result = await query(
    `INSERT INTO testimonials (guest_name, rating, comment, status)
     VALUES (?, ?, ?, 'pending')`,
    [guestName.trim(), numericRating, comment.trim()],
  );
  return {
    success: true,
    id: result.insertId,
    message: "Feedback submitted for review.",
  };
};

export const listApprovedTestimonials = async () => {
  await ensureTestimonialsSchema();
  return query(
    `SELECT id, guest_name, rating, comment, created_at
     FROM testimonials WHERE status = 'approved' ORDER BY created_at DESC`,
  );
};

export const listPendingTestimonials = async () => {
  await ensureTestimonialsSchema();
  return query(
    `SELECT id, guest_name, rating, comment, created_at
     FROM testimonials WHERE status = 'pending' ORDER BY created_at ASC`,
  );
};

export const moderateTestimonial = async (testimonialId, status) => {
  if (
    !Number.isInteger(Number(testimonialId)) ||
    !["approved", "rejected"].includes(status)
  ) {
    const error = new Error(
      "A valid testimonial and moderation status are required.",
    );
    error.statusCode = 400;
    throw error;
  }
  await ensureTestimonialsSchema();
  const result = await query(
    `UPDATE testimonials SET status = ? WHERE id = ? AND status = 'pending'`,
    [status, testimonialId],
  );
  if (!result.affectedRows) {
    const error = new Error("Pending testimonial not found.");
    error.statusCode = 404;
    throw error;
  }
  return { success: true, message: `Testimonial ${status}.` };
};
