const pool = require("../config/db");
const priorities = ["low", "medium", "high"];

async function listTasks(_req, res, next) {
  try {
    const [rows] = await pool.execute(
      "SELECT id, title, description, priority, is_completed, due_date, created_at, updated_at FROM tasks ORDER BY is_completed ASC, created_at DESC"
    );
    res.json(rows);
  } catch (error) { next(error); }
}
async function createTask(req, res, next) {
  const title = typeof req.body.title === "string" ? req.body.title.trim() : "";
  const description = typeof req.body.description === "string" ? req.body.description.trim() : null;
  const priority = req.body.priority || "medium";

  if (
    req.body.is_completed !== undefined &&
    typeof req.body.is_completed !== "boolean"
  ) {
    return res.status(400).json({
      error: "is_completed must be true or false."
    });
  }

  const dueDate = req.body.due_date || null;

  if (dueDate !== null && !isValidDateOnly(dueDate)) {
    return res.status(400).json({
      error: "Due date must be a valid date in YYYY-MM-DD format."
    });
  }

  if (!title) {
    return res.status(400).json({ error: "Task title is required." });
  }

  if (title.length > 255) {
    return res.status(400).json({
      error: "Task title must be 255 characters or fewer."
    });
  }

  if (!priorities.includes(priority)) {
    return res.status(400).json({
      error: "Priority must be low, medium, or high."
    });
  }

  try {
    const isCompleted = req.body.is_completed ?? false;

    const [result] = await pool.execute(
      "INSERT INTO tasks (title, description, priority, is_completed, due_date) VALUES (?, ?, ?, ?, ?)",
      [title, description, priority, isCompleted, dueDate]
    );

    const [rows] = await pool.execute(
      "SELECT * FROM tasks WHERE id = ?",
      [result.insertId]
    );

    res.status(201).json(rows[0]);
  } catch (error) {
    next(error);
  }
}
async function updateTask(req, res, next) {
  const { id } = req.params;
  const allowed = ["title", "description", "priority", "is_completed", "due_date"];
  const updates = [];
  const values = [];
  for (const key of allowed) {
    if (!Object.prototype.hasOwnProperty.call(req.body, key)) continue;
    let value = req.body[key];
    if (key === "title") {
      if (typeof value !== "string" || !value.trim()) return res.status(400).json({ error: "Task title cannot be empty." });
      value = value.trim();
      if (value.length > 255) return res.status(400).json({ error: "Task title must be 255 characters or fewer." });
    }
    if (key === "priority" && !priorities.includes(value)) return res.status(400).json({ error: "Priority must be low, medium, or high." });
    if (key === "is_completed" && typeof value !== "boolean") return res.status(400).json({ error: "is_completed must be true or false." });
    // Validate due date
    // Validate due date
    if (key === "due_date" && value !== null && value !== "") {
      if (!isValidDateOnly(value)) {
        return res.status(400).json({
          error: "Due date must be a valid date in YYYY-MM-DD format."
        });
      }
    }
    updates.push(`${key} = ?`);
    values.push(value === "" ? null : value);
  }

  if (!updates.length) return res.status(400).json({ error: "Provide at least one field to update." });
  try {
    const [existing] = await pool.execute("SELECT id FROM tasks WHERE id = ?", [id]);
    if (!existing.length) return res.status(404).json({ error: "Task not found." });
    values.push(id);
    await pool.execute(`UPDATE tasks SET ${updates.join(", ")} WHERE id = ?`, values);
    const [rows] = await pool.execute("SELECT * FROM tasks WHERE id = ?", [id]);
    res.json(rows[0]);
  } catch (error) { next(error); }
}

async function deleteTask(req, res, next) {
  try {
    const [result] = await pool.execute("DELETE FROM tasks WHERE id = ?", [req.params.id]);
    if (!result.affectedRows) return res.status(404).json({ error: "Task not found." });
    res.status(204).end();
  } catch (error) { next(error); }
}
function isValidDateOnly(value) {
  if (typeof value !== "string") {
    return false;
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const [year, month, day] = value.split("-").map(Number);

  if (year < 1000 || year > 9999) {
    return false;
  }

  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

module.exports = { listTasks, createTask, updateTask, deleteTask };
