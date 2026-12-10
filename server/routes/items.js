import { Router } from "express";
import { pool } from "../db.js";
import {
  readId,
  readPagination,
  sendError,
  sendInvalidPagination,
} from "../utils.js";

const router = Router();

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

  // Only public fields: no email, no password hash.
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

export default router;