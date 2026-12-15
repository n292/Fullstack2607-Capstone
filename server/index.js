import path from "node:path";
import { fileURLToPath } from "node:url";
import cors from "cors";
import express from "express";
import { pool } from "./db.js";
import authRouter from "./routes/auth.js";
import categoriesRouter from "./routes/categories.js";
import itemsRouter from "./routes/items.js";
import reviewsRouter from "./routes/reviews.js";
import usersRouter from "./routes/users.js";
import { sendError } from "./utils.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distPath = path.resolve(__dirname, "../dist");

const app = express();
const port = Number(process.env.PORT || 3001);

app.disable("x-powered-by");

if (process.env.CORS_ORIGIN) {
  const origins = process.env.CORS_ORIGIN.split(",").map((value) =>
    value.trim()
  );
  app.use("/api", cors({ origin: origins }));
}

app.use(express.json({ limit: "10kb" }));

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/auth", authRouter);
app.use("/api/categories", categoriesRouter);
app.use("/api/items", itemsRouter);
app.use("/api/reviews", reviewsRouter);
app.use("/api/users", usersRouter);

app.use("/api", (req, res) => {
  sendError(res, 404, "NOT_FOUND", "API endpoint not found.");
});


app.use(express.static(distPath));
app.get(/^(?!\/api).*/, (req, res) => {
  res.sendFile(path.join(distPath, "index.html"), (error) => {
    if (error && !res.headersSent) {
      sendError(res, 404, "NOT_FOUND", "Not found.");
    }
  });
});

app.use((error, req, res, next) => {
  if (error.type === "entity.parse.failed") {
    return sendError(res, 400, "INVALID_JSON", "Request body is not valid JSON.");
  }

  if (error.type === "entity.too.large") {
    return sendError(res, 413, "PAYLOAD_TOO_LARGE", "Request body is too large.");
  }

  console.error(error);

  sendError(res, 500, "SERVER_ERROR", "Something went wrong. Please try again.");
});

try {
  await pool.query("SELECT 1");

  app.listen(port, () => {
    console.log(`ReviewHub running on port ${port}`);
  });
} catch (error) {
  console.error("Could not connect to the database:", error.message);
  await pool.end();
  process.exitCode = 1;
}