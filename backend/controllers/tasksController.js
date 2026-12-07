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
  const dueDate = req.body.due_date || null;
  if (!title) return res.status(400).json({ error: "Task title is required." });
  if (title.length > 255) return res.status(400).json({ error: "Task title must be 255 characters or fewer." });
  if (!priorities.includes(priority)) return res.status(400).json({ error: "Priority must be low, medium, or high." });
  try {
    const [result] = await pool.execute(
      "INSERT INTO tasks (title, description, priority, due_date) VALUES (?, ?, ?, ?)",
      [title, description, priority, dueDate]
    );
    const [rows] = await pool.execute("SELECT * FROM tasks WHERE id = ?", [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (error) { next(error); }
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

module.exports = { listTasks, createTask, updateTask, deleteTask };
