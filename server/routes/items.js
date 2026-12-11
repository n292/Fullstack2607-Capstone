import { Router } from "express";
import { requireAuth } from "../auth.js";
import { pool } from "../db.js";
import {
  readId,
  readPagination,
  sendError,
  sendInvalidPagination,
} from "../utils.js";

const router = Router();

const charCount = (value) => [...value].length;

function validateNewItem(body) {
  
  const title =
    typeof body.title === "string" ? body.title.replace(/\s+/g, " ").trim() : "";
  const description =
    typeof body.description === "string" ? body.description.trim() : "";
  const categoryId = readId(String(body.categoryId ?? ""));
  const fields = {};

  if (title.length === 0) {
    fields.title = "Enter a title.";
  } else if (charCount(title) > 120) {
    fields.title = "Use 120 characters or fewer.";
  }

  if (categoryId === null) {
    fields.categoryId = "Choose a category.";
  }

  if (charCount(description) < 10) {
    fields.description = "Use at least 10 characters.";
  } else if (charCount(description) > 2000) {
    fields.description = "Use 2000 characters or fewer.";
  }

  return { values: { title, categoryId, description }, fields };
}

// GET /api/items?page=1&limit=12
router.get("/", async (req, res) => {
  const pagination = readPagination(req.query, 12);

  if (!pagination) {
    return sendInvalidPagination(res);
  }

  const { page, limit, offset } = pagination;

  const result = await pool.query(
    `
      SELECT
        i.id,
        i.title,
        i.description,
        c.name AS category,
        ROUND(AVG(r.rating), 1)::DOUBLE PRECISION AS "averageRating",
        COUNT(r.id)::INTEGER AS "reviewCount",
        (COUNT(*) OVER())::INTEGER AS total
      FROM items i
      JOIN categories c ON c.id = i.category_id
      LEFT JOIN reviews r ON r.item_id = i.id
      GROUP BY i.id, c.name
      ORDER BY i.created_at DESC, i.id DESC
      LIMIT $1 OFFSET $2
    `,
    [limit, offset]
  );

  let total = result.rows[0]?.total;

  if (total === undefined) {
    const count = await pool.query(
      "SELECT COUNT(*)::INTEGER AS total FROM items"
    );
    total = count.rows[0].total;
  }

  res.json({
    items: result.rows.map(({ total: _total, ...item }) => item),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
});

// POST /api/items  { title, categoryId, description }
router.post("/", requireAuth, async (req, res) => {
  const { values, fields } = validateNewItem(req.body ?? {});

  if (Object.keys(fields).length > 0) {
    return sendError(
      res,
      400,
      "VALIDATION_ERROR",
      "Please fix the highlighted fields.",
      fields
    );
  }

  const category = await pool.query("SELECT 1 FROM categories WHERE id = $1", [
    values.categoryId,
  ]);

  if (category.rowCount === 0) {
    return sendError(
      res,
      400,
      "VALIDATION_ERROR",
      "Please fix the highlighted fields.",
      { categoryId: "Choose a valid category." }
    );
  }

  try {
    const result = await pool.query(
      `
        INSERT INTO items (created_by, category_id, title, description)
        VALUES ($1, $2, $3, $4)
        RETURNING
          id,
          title,
          description,
          category_id AS "categoryId",
          created_at AS "createdAt"
      `,
      [req.userId, values.categoryId, values.title, values.description]
    );

    return res.status(201).json({ item: result.rows[0] });
  } catch (error) {
    
    if (error.constraint === "items_category_title_unique") {
      const existing = await pool.query(
        "SELECT id FROM items WHERE category_id = $1 AND LOWER(title) = LOWER($2)",
        [values.categoryId, values.title]
      );

      return sendError(
        res,
        409,
        "DUPLICATE_ITEM",
        "That item already exists in this category.",
        undefined,
        { existingItemId: existing.rows[0]?.id }
      );
    }

    if (error.constraint === "items_created_by_fkey") {
      return sendError(res, 401, "UNAUTHORIZED", "Please log in again.");
    }

    throw error;
  }
});

// GET /api/items/:itemId
router.get("/:itemId", async (req, res) => {
  const itemId = readId(req.params.itemId);

  if (itemId === null) {
    return sendError(res, 404, "ITEM_NOT_FOUND", "Item not found.");
  }

  const result = await pool.query(
    `
      SELECT
        i.id,
        i.title,
        i.description,
        i.created_at AS "createdAt",
        c.name AS category,
        u.username AS "submittedBy",
        ROUND(AVG(r.rating), 1)::DOUBLE PRECISION AS "averageRating",
        COUNT(r.id)::INTEGER AS "reviewCount"
      FROM items i
      JOIN categories c ON c.id = i.category_id
      JOIN users u ON u.id = i.created_by
      LEFT JOIN reviews r ON r.item_id = i.id
      WHERE i.id = $1
      GROUP BY i.id, c.name, u.username
    `,
    [itemId]
  );

  if (result.rowCount === 0) {
    return sendError(res, 404, "ITEM_NOT_FOUND", "Item not found.");
  }

  res.json({ item: result.rows[0] });
});

// GET /api/items/:itemId/reviews?page=1&limit=10
router.get("/:itemId/reviews", async (req, res) => {
  const itemId = readId(req.params.itemId);

  if (itemId === null) {
    return sendError(res, 404, "ITEM_NOT_FOUND", "Item not found.");
  }

  const pagination = readPagination(req.query, 10);

  if (!pagination) {
    return sendInvalidPagination(res);
  }

  const { page, limit, offset } = pagination;

  const exists = await pool.query("SELECT 1 FROM items WHERE id = $1", [
    itemId,
  ]);

  if (exists.rowCount === 0) {
    return sendError(res, 404, "ITEM_NOT_FOUND", "Item not found.");
  }

  const result = await pool.query(
    `
      SELECT
        r.id,
        r.user_id AS "userId",
        u.username,
        r.rating,
        r.body,
        r.created_at AS "createdAt",
        r.updated_at AS "updatedAt",
        (COUNT(*) OVER())::INTEGER AS total
      FROM reviews r
      JOIN users u ON u.id = r.user_id
      WHERE r.item_id = $1
      ORDER BY r.created_at DESC, r.id DESC
      LIMIT $2 OFFSET $3
    `,
    [itemId, limit, offset]
  );

  let total = result.rows[0]?.total;

  if (total === undefined) {
    const count = await pool.query(
      "SELECT COUNT(*)::INTEGER AS total FROM reviews WHERE item_id = $1",
      [itemId]
    );
    total = count.rows[0].total;
  }

  res.json({
    reviews: result.rows.map(({ total: _total, ...review }) => review),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
});
function validateNewReview(body) {
  const text = typeof body.body === "string" ? body.body.trim() : "";
  const fields = {};

  // Whole numbers only: 4 is fine, "4" and 4.5 are not.
  if (!Number.isInteger(body.rating) || body.rating < 1 || body.rating > 5) {
    fields.rating = "Choose a rating from 1 to 5.";
  }

  if (charCount(text) < 10) {
    fields.body = "Use at least 10 characters.";
  } else if (charCount(text) > 2000) {
    fields.body = "Use 2000 characters or fewer.";
  }

  return { values: { rating: body.rating, body: text }, fields };
}

// GET /api/items/:itemId/reviews/mine
router.get("/:itemId/reviews/mine", requireAuth, async (req, res) => {
  const itemId = readId(req.params.itemId);

  if (itemId === null) {
    return sendError(res, 404, "ITEM_NOT_FOUND", "Item not found.");
  }

  const result = await pool.query(
    `
      SELECT
        r.id,
        r.user_id AS "userId",
        u.username,
        r.rating,
        r.body,
        r.created_at AS "createdAt",
        r.updated_at AS "updatedAt"
      FROM reviews r
      JOIN users u ON u.id = r.user_id
      WHERE r.item_id = $1 AND r.user_id = $2
    `,
    [itemId, req.userId]
  );

  res.json({ review: result.rows[0] ?? null });
});

// POST /api/items/:itemId/reviews  { rating, body }
router.post("/:itemId/reviews", requireAuth, async (req, res) => {
  const itemId = readId(req.params.itemId);

  if (itemId === null) {
    return sendError(res, 404, "ITEM_NOT_FOUND", "Item not found.");
  }

  const { values, fields } = validateNewReview(req.body ?? {});

  if (Object.keys(fields).length > 0) {
    return sendError(
      res,
      400,
      "VALIDATION_ERROR",
      "Please fix the highlighted fields.",
      fields
    );
  }

  const item = await pool.query("SELECT 1 FROM items WHERE id = $1", [itemId]);

  if (item.rowCount === 0) {
    return sendError(res, 404, "ITEM_NOT_FOUND", "Item not found.");
  }

  try {
    const result = await pool.query(
      `
        WITH inserted AS (
          INSERT INTO reviews (user_id, item_id, rating, body)
          VALUES ($1, $2, $3, $4)
          RETURNING *
        )
        SELECT
          ins.id,
          ins.user_id AS "userId",
          u.username,
          ins.rating,
          ins.body,
          ins.created_at AS "createdAt",
          ins.updated_at AS "updatedAt"
        FROM inserted ins
        JOIN users u ON u.id = ins.user_id
      `,
      [req.userId, itemId, values.rating, values.body]
    );

    return res.status(201).json({ review: result.rows[0] });
  } catch (error) {
    
    if (error.code === "23505") {
      const existing = await pool.query(
        "SELECT id FROM reviews WHERE user_id = $1 AND item_id = $2",
        [req.userId, itemId]
      );

      return sendError(
        res,
        409,
        "DUPLICATE_REVIEW",
        "You've already reviewed this item.",
        undefined,
        { existingReviewId: existing.rows[0]?.id }
      );
    }

    
    if (error.constraint === "reviews_user_id_fkey") {
      return sendError(res, 401, "UNAUTHORIZED", "Please log in again.");
    }

    
    if (error.constraint === "reviews_item_id_fkey") {
      return sendError(res, 404, "ITEM_NOT_FOUND", "Item not found.");
    }

    throw error;
  }
});

export default router;