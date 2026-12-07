require("dotenv").config();
const express = require("express");
const cors = require("cors");
const pool = require("./config/db");
const tasksRouter = require("./routes/tasks");

const app = express();
app.use(cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:5173" }));
app.use(express.json({ limit: "20kb" }));
app.get("/api/health", async (_req, res) => {
  try { await pool.query("SELECT 1"); res.json({ status: "ok", database: "connected" }); }
  catch (_error) { res.status(503).json({ status: "error", database: "disconnected" }); }
});
app.use("/api/tasks", tasksRouter);
app.use((req, res) => res.status(404).json({ error: `Route ${req.method} ${req.path} was not found.` }));
app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(500).json({ error: "Server error. Check that MySQL is running and the backend .env settings are correct." });
});

const port = Number(process.env.PORT || 5000);
app.listen(port, () => console.log(`Todo API listening at http://localhost:${port}`));
