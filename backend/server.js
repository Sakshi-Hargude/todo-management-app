require("dotenv").config();
const express = require("express");
const cors = require("cors");
const pool = require("./config/db");
const tasksRouter = require("./routes/tasks");
const helmet = require('helmet');

const app = express();
app.use(helmet());
app.disable('x-powered-by');


const allowedOrigins = [
  process.env.CLIENT_ORIGIN || "http://localhost:5173"
];

app.use(cors({
  origin: function (origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(null, false);
  },
  methods: ["GET", "POST", "PATCH", "DELETE"],
  credentials: true
}));
app.use(express.json({ limit: "20kb" }));
app.get("/api/health", async (_req, res) => {
  try { await pool.query("SELECT 1"); res.json({ status: "ok", database: "connected" }); }
  catch (_error) { res.status(503).json({ status: "error", database: "disconnected" }); }
});
app.use("/api/tasks", tasksRouter);
app.use((req, res) => res.status(404).json({ error: `Route ${req.method} ${req.path} was not found.` }));
app.use((error, _req, res, _next) => {

  if (error.type === "entity.too.large") {
    return res.status(413).json({
      error: "Request body too large. Maximum allowed size is 20 KB."
    });
  }

  if (error.type === "entity.parse.failed") {
    return res.status(400).json({
      error: "Invalid JSON request body."
    });
  }

  console.error(error);

  return res.status(500).json({
    error: "Server error. Check that MySQL is running and the backend .env settings are correct."
  });
});

const port = Number(process.env.PORT || 5010);

if (require.main === module) {
  app.listen(port, () => {
    console.log(`Todo API listening at http://localhost:${port}`);
  });
}

module.exports = app;
