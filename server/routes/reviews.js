import { Router } from "express";
import { requireAuth } from "../auth.js";
import { pool } from "../db.js";
import { readId, sendError } from "../utils.js";

const router = Router();

const charCount = (value) => [...value].length;

const notFound = (res) =>
  sendError(res, 404, "REVIEW_NOT_FOUND", "Review not found.");


const REVIEW_SELECT = `
  SELECT
    r.id,
    r.user_id AS "userId",
    u.username,
    r.item_id AS "itemId",
    i.title AS "itemTitle",
    c.name AS category,
    r.rating,
    r.body,
    r.created_at AS "createdAt",
    r.updated_at AS "updatedAt"
`;

// GET /api/reviews/:reviewId
router.get("/:reviewId", async (req, res) => {
  const reviewId = readId(req.params.reviewId);

  if (reviewId === null) {
    return notFound(res);
  }

  const result = await pool.query(
    `
      ${REVIEW_SELECT}
      FROM reviews r
      JOIN users u ON u.id = r.user_id
      JOIN items i ON i.id = r.item_id
      JOIN categories c ON c.id = i.category_id
      WHERE r.id = $1
    `,
    [reviewId]
  );

  if (result.rowCount === 0) {
    return notFound(res);
  }

  res.json({ review: result.rows[0] });
});

// PATCH /api/reviews/:reviewId  { rating?, body? }  (author only)
router.patch("/:reviewId", requireAuth, async (req, res) => {
  const reviewId = readId(req.params.reviewId);

  if (reviewId === null) {
    return notFound(res);
  }


  const existing = await pool.query(
    "SELECT user_id FROM reviews WHERE id = $1",
    [reviewId]
  );

  if (existing.rowCount === 0) {
    return notFound(res);
  }

  if (existing.rows[0].user_id !== req.userId) {
    return sendError(
      res,
      403,
      "FORBIDDEN",
      "You can only edit your own reviews."
    );
  }


  const input = req.body ?? {};

  if (input.rating === undefined && input.body === undefined) {
    return sendError(
      res,
      400,
      "VALIDATION_ERROR",
      "Provide a rating or review text to change."
    );
  }

  const fields = {};
  let rating = null;
  let body = null;

  if (input.rating !== undefined) {
    if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5) {
      fields.rating = "Choose a rating from 1 to 5.";
    } else {
      rating = input.rating;
    }
  }

  if (input.body !== undefined) {
    const text = typeof input.body === "string" ? input.body.trim() : "";

    if (charCount(text) < 10) {
      fields.body = "Use at least 10 characters.";
    } else if (charCount(text) > 2000) {
      fields.body = "Use 2000 characters or fewer.";
    } else {
      body = text;
    }
  }

  if (Object.keys(fields).length > 0) {
    return sendError(
      res,
      400,
      "VALIDATION_ERROR",
      "Please fix the highlighted fields.",
      fields
    );
  }

  
  const result = await pool.query(
    `
      WITH updated AS (
        UPDATE reviews
        SET rating = COALESCE($3::smallint, rating),
            body = COALESCE($4::text, body),
            updated_at = NOW()
        WHERE id = $1 AND user_id = $2
        RETURNING *
      )
      ${REVIEW_SELECT}
      FROM updated r
      JOIN users u ON u.id = r.user_id
      JOIN items i ON i.id = r.item_id
      JOIN categories c ON c.id = i.category_id
    `,
    [reviewId, req.userId, rating, body]
  );

 
  if (result.rowCount === 0) {
    return notFound(res);
  }

  res.json({ review: result.rows[0] });
});
// DELETE /api/reviews/:reviewId  (author only)
router.delete("/:reviewId", requireAuth, async (req, res) => {
  const reviewId = readId(req.params.reviewId);

  if (reviewId === null) {
    return notFound(res);
  }

  const existing = await pool.query(
    "SELECT user_id FROM reviews WHERE id = $1",
    [reviewId]
  );

  if (existing.rowCount === 0) {
    return notFound(res);
  }

  if (existing.rows[0].user_id !== req.userId) {
    return sendError(
      res,
      403,
      "FORBIDDEN",
      "You can only delete your own reviews."
    );
  }

  const result = await pool.query(
    "DELETE FROM reviews WHERE id = $1 AND user_id = $2",
    [reviewId, req.userId]
  );

  
  if (result.rowCount === 0) {
    return notFound(res);
  }

  res.status(204).end();
});
export default router;