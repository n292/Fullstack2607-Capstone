import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import { pool } from "./db.js";
import itemsRouter from "./routes/items.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distPath = path.resolve(__dirname, "../dist");

const app = express();
const port = Number(process.env.PORT || 3001);

app.disable("x-powered-by");

app.use("/api/items", itemsRouter);

app.use("/api", (req, res) => {
  res.status(404).json({
    error: {
      code: "NOT_FOUND",
      message: "API endpoint not found.",
    },
  });
});

// Serve the built frontend (after `npm run build`)
app.use(express.static(distPath));
app.get(/^(?!\/api).*/, (req, res) => {
  res.sendFile(path.join(distPath, "index.html"));
});

app.use((error, req, res, next) => {
  console.error(error);

  res.status(500).json({
    error: {
      code: "SERVER_ERROR",
      message: "Something went wrong. Please try again.",
    },
  });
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