import { Router } from "express";
import { pool } from "../db.js";

const router = Router();

// GET /api/categories
router.get("/", async (req, res) => {
  const result = await pool.query(
    "SELECT id, name FROM categories ORDER BY name"
  );

  res.json({ categories: result.rows });
});

export default router;