import { useEffect, useMemo, useState } from "react";
import "./App.css";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

async function request(path, options = {}) {
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...options.headers },
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error || `Request failed (${response.status})`);
  }
  return response.status === 204 ? null : response.json();
}

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState("medium");
  const [dueDate, setDueDate] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  async function refreshTasks() {
    try { setTasks(await request("/tasks")); setError(""); }
    catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }
  useEffect(() => { refreshTasks(); }, []);

  function resetForm() { setTitle(""); setPriority("medium"); setDueDate(""); setEditingId(null); }

  async function submitTask(event) {
    event.preventDefault();
    if (!title.trim()) return;
    const payload = { title: title.trim(), priority, due_date: dueDate || null };
    try {
      if (editingId) await request(`/tasks/${editingId}`, { method: "PATCH", body: JSON.stringify(payload) });
      else await request("/tasks", { method: "POST", body: JSON.stringify(payload) });
      resetForm(); await refreshTasks();
    } catch (err) { setError(err.message); }
  }

  function beginEdit(task) {
    setEditingId(task.id); setTitle(task.title); setPriority(task.priority);
    setDueDate(task.due_date ? String(task.due_date).slice(0, 10) : "");
    document.querySelector("#task-title")?.focus();
  }

  async function toggleTask(task) {
    try { await request(`/tasks/${task.id}`, { method: "PATCH", body: JSON.stringify({ is_completed: !task.is_completed }) }); await refreshTasks(); }
    catch (err) { setError(err.message); }
  }

  async function removeTask(id) {
    try { await request(`/tasks/${id}`, { method: "DELETE" }); if (editingId === id) resetForm(); await refreshTasks(); }
    catch (err) { setError(err.message); }
  }

  const visibleTasks = useMemo(() => tasks.filter((task) => {
    const matchesFilter = filter === "all" || (filter === "active" && !task.is_completed) || (filter === "completed" && task.is_completed) || (filter === "important" && task.priority === "high");
    return matchesFilter && task.title.toLowerCase().includes(query.toLowerCase());
  }), [tasks, filter, query]);
  const filters = [["all", "All tasks", "?"], ["important", "Important", "?"], ["active", "To do", "?"], ["completed", "Completed", "?"]];

  return <main className="app-shell">
    <aside className="sidebar">
      <div className="brand"><span className="brand-mark">?</span><div><b>Taskly</b><small>PERSONAL PLANNER</small></div></div>
      <button className="new-task" onClick={() => { resetForm(); document.querySelector("#task-title")?.focus(); }}>+ <span>New task</span></button>
      <p className="side-label">WORKSPACE</p>
      <nav>{filters.map(([key, label, icon]) => <button key={key} className={filter === key ? "nav-item selected" : "nav-item"} onClick={() => setFilter(key)}><span>{icon}</span>{label}<b>{key === "all" ? tasks.length : key === "completed" ? tasks.filter((task) => task.is_completed).length : key === "active" ? tasks.filter((task) => !task.is_completed).length : ""}</b></button>)}</nav>
      <div className="sidebar-bottom"><span className="avatar">S</span><div><b>Your workspace</b><small>Personal account</small></div></div>
    </aside>
    <section className="main-panel">
      <header className="topbar"><div><p className="eyebrow">YOUR SPACE / TASKS</p><h1>Good things get done.</h1><p className="subtitle">A little progress each day adds up.</p></div><div className="date-chip">? &nbsp;{new Date().toLocaleDateString(undefined, { weekday: "short", month: "long", day: "numeric" })}</div></header>
      <div className="content">
        <form className="task-form" onSubmit={submitTask}><span className="plus-icon">+</span><input id="task-title" maxLength="255" value={title} onChange={(event) => setTitle(event.target.value)} placeholder={editingId ? "Update your task" : "What needs to get done?"} aria-label="Task title" required/><select value={priority} onChange={(event) => setPriority(event.target.value)} aria-label="Priority"><option value="low">Low</option><option value="medium">Medium</option><option value="high">Important</option></select><input className="due-input" type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} aria-label="Due date"/><button className="add-button">{editingId ? "Save" : "Add task"} <span>?</span></button>{editingId && <button type="button" className="cancel-button" onClick={resetForm}>Cancel</button>}</form>
        {error && <div className="error-box" role="alert">{error} <button onClick={() => setError("")} aria-label="Dismiss error">�</button></div>}
        <div className="list-heading"><div><h2>{filters.find(([key]) => key === filter)?.[1]}</h2><p>{visibleTasks.length} {visibleTasks.length === 1 ? "task" : "tasks"} in your list</p></div><label className="search">? <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search tasks"/></label></div>
        <div className="task-list">
          {loading ? <div className="empty-state"><p>Loading your tasks�</p></div> : visibleTasks.map((task) => <article className={`task-card ${task.is_completed ? "is-done" : ""}`} key={task.id}><button className={`check ${task.is_completed ? "checked" : ""}`} onClick={() => toggleTask(task)} aria-label={task.is_completed ? "Mark task active" : "Complete task"}>{task.is_completed ? "?" : ""}</button><div className="task-copy"><h3>{task.title}</h3><p>{task.due_date ? `Due ${new Date(`${String(task.due_date).slice(0, 10)}T12:00:00`).toLocaleDateString()}` : `Added ${new Date(task.created_at).toLocaleDateString()}`}</p></div><span className={`priority ${task.priority}`}>{task.priority === "high" ? "Important" : task.priority}</span><button className="edit-button" onClick={() => beginEdit(task)} aria-label={`Edit ${task.title}`}>Edit</button><button className="delete-button" onClick={() => removeTask(task.id)} aria-label={`Delete ${task.title}`}>�</button></article>)}
          {!loading && visibleTasks.length === 0 && <div className="empty-state"><div>?</div><h3>{tasks.length ? "No matching tasks" : "Your list has room to grow"}</h3><p>{tasks.length ? "Try another filter or search." : "Add a task above and make today count."}</p></div>}
        </div>
        <footer className="list-footer"><span>Keep going � you're doing great.</span><span>{tasks.filter((task) => task.is_completed).length} of {tasks.length} completed</span></footer>
      </div>
    </section>
  </main>;
}
