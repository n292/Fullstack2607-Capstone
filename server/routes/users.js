import { Router } from "express";
import { requireAuth } from "../auth.js";
import { pool } from "../db.js";
import { readPagination, sendInvalidPagination } from "../utils.js";

const router = Router();
router.get("/me/reviews", requireAuth, async (req, res) => {
  const pagination = readPagination(req.query, 10);

  if (!pagination) {
    return sendInvalidPagination(res);
  }

  const { page, limit, offset } = pagination;

  const result = await pool.query(
    `
      SELECT
        r.id,
        r.item_id AS "itemId",
        i.title AS "itemTitle",
        c.name AS category,
        r.rating,
        r.body,
        r.created_at AS "createdAt",
        r.updated_at AS "updatedAt",
        (COUNT(*) OVER())::INTEGER AS total
      FROM reviews r
      JOIN items i ON i.id = r.item_id
      JOIN categories c ON c.id = i.category_id
      WHERE r.user_id = $1
      ORDER BY r.updated_at DESC, r.id DESC
      LIMIT $2 OFFSET $3
    `,
    [req.userId, limit, offset]
  );

  let total = result.rows[0]?.total;

 
  if (total === undefined) {
    const count = await pool.query(
      "SELECT COUNT(*)::INTEGER AS total FROM reviews WHERE user_id = $1",
      [req.userId]
    );
    total = count.rows[0].total;
  }

  res.json({
    reviews: result.rows.map(({ total: _total, ...review }) => review),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
});

export default router;