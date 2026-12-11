import jwt from "jsonwebtoken";
import { sendError } from "./utils.js";

const secret = process.env.JWT_SECRET;

if (!secret || secret.length < 32) {
  throw new Error(
    "JWT_SECRET is missing or too short. Add a random 32+ character value to your .env file."
  );
}

export function signToken(userId) {
  return jwt.sign({}, secret, {
    subject: String(userId),
    expiresIn: "7d",
    algorithm: "HS256",
  });
}

// Protects a route. Sets req.userId from the verified token.
export function requireAuth(req, res, next) {
  const [scheme, token] = (req.get("authorization") ?? "").split(" ");

  if (scheme !== "Bearer" || !token) {
    return sendError(res, 401, "UNAUTHORIZED", "Please log in to continue.");
  }

  try {
    const payload = jwt.verify(token, secret, { algorithms: ["HS256"] });
    const userId = Number(payload.sub);

    if (!Number.isInteger(userId)) {
      throw new Error("Bad subject");
    }

    req.userId = userId;
    next();
  } catch {
    return sendError(
      res,
      401,
      "UNAUTHORIZED",
      "Your session has expired. Please log in again."
    );
  }
}