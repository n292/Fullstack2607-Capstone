import bcrypt from "bcryptjs";
import { Router } from "express";
import { requireAuth, signToken } from "../auth.js";
import { pool } from "../db.js";
import { sendError } from "../utils.js";

const router = Router();

const USERNAME_PATTERN = /^[A-Za-z0-9_]{3,30}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const BCRYPT_ROUNDS = 10;


const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", BCRYPT_ROUNDS);

function validateRegistration(body) {
  const username = typeof body.username === "string" ? body.username.trim() : "";
  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const fields = {};

  if (!USERNAME_PATTERN.test(username)) {
    fields.username = "Use 3–30 letters, numbers, or underscores.";
  }

  if (email.length > 254 || !EMAIL_PATTERN.test(email)) {
    fields.email = "Enter a valid email address.";
  }

  if (password.length < 8) {
    fields.password = "Use at least 8 characters.";
  } else if (Buffer.byteLength(password) > 72) {
    fields.password = "Password is too long (72 bytes maximum).";
  }

  return { values: { username, email, password }, fields };
}

// POST /api/auth/register
router.post("/register", async (req, res) => {
  const { values, fields } = validateRegistration(req.body ?? {});

  if (Object.keys(fields).length > 0) {
    return sendError(
      res,
      400,
      "VALIDATION_ERROR",
      "Please fix the highlighted fields.",
      fields
    );
  }

  const passwordHash = await bcrypt.hash(values.password, BCRYPT_ROUNDS);

  try {
    const result = await pool.query(
      `
        INSERT INTO users (username, email, password_hash)
        VALUES ($1, $2, $3)
        RETURNING id, username
      `,
      [values.username, values.email, passwordHash]
    );

    const user = result.rows[0];

    return res.status(201).json({ user, token: signToken(user.id) });
  } catch (error) {
    // 23505 = unique violation. The unique indexes decide, so two
    // simultaneous signups can't both succeed.
    if (error.code === "23505") {
      const field = error.constraint === "users_email_unique" ? "email" : "username";
      const message =
        field === "email"
          ? "An account with that email already exists."
          : "That username is taken.";

      return sendError(res, 409, "DUPLICATE_ACCOUNT", message, {
        [field]: message,
      });
    }

    throw error;
  }
});

// POST /api/auth/login
router.post("/login", async (req, res) => {
  const body = req.body ?? {};
  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!email || !password) {
    return sendError(
      res,
      400,
      "VALIDATION_ERROR",
      "Email and password are required."
    );
  }

  const result = await pool.query(
    "SELECT id, username, password_hash FROM users WHERE LOWER(email) = $1",
    [email]
  );

  const user = result.rows[0];
  const passwordMatches = await bcrypt.compare(
    password,
    user?.password_hash ?? DUMMY_HASH
  );

  if (!user || !passwordMatches) {
    return sendError(
      res,
      401,
      "INVALID_CREDENTIALS",
      "Incorrect email or password."
    );
  }

  res.json({
    user: { id: user.id, username: user.username },
    token: signToken(user.id),
  });
});

// GET /api/auth/me
router.get("/me", requireAuth, async (req, res) => {
  const result = await pool.query(
    "SELECT id, username FROM users WHERE id = $1",
    [req.userId]
  );

  if (result.rowCount === 0) {
    return sendError(res, 401, "UNAUTHORIZED", "Please log in again.");
  }

  res.json({ user: result.rows[0] });
});

export default router;