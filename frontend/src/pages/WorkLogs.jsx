import { useEffect, useState } from "react";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import { taskAPI, workLogAPI } from "../services/api";
import "../styles/work-logs.css";

const today = () => new Date().toISOString().slice(0, 10);
const emptyForm = { task_id: "", work_date: today(), duration_minutes: "60", summary: "" };

function WorkLogs() {
  const [logs, setLogs] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const [logsResponse, tasksResponse] = await Promise.all([
        workLogAPI.getAll(),
        taskAPI.getAll(),
      ]);
      setLogs(logsResponse.data);
      setTasks(tasksResponse.data);
    } catch (err) {
      setError(err.response?.data?.detail || "Could not load work logs. Check your login and backend connection.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
    setShowForm(false);
  };

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    const payload = {
      task_id: form.task_id ? Number(form.task_id) : null,
      work_date: form.work_date,
      duration_minutes: Number(form.duration_minutes),
      summary: form.summary.trim(),
    };
    try {
      if (editingId) await workLogAPI.update(editingId, payload);
      else await workLogAPI.create(payload);
      resetForm();
      await load();
    } catch (err) {
      setError(err.response?.data?.detail || "Could not save this work log.");
    } finally {
      setSaving(false);
    }
  };

  const edit = (log) => {
    setForm({
      task_id: log.task_id ? String(log.task_id) : "",
      work_date: log.work_date,
      duration_minutes: String(log.duration_minutes),
      summary: log.summary,
    });
    setEditingId(log.id);
    setShowForm(true);
  };

  const remove = async (log) => {
    if (!window.confirm("Delete this work log?")) return;
    try {
      setError("");
      await workLogAPI.delete(log.id);
      await load();
    } catch (err) {
      setError(err.response?.data?.detail || "Could not delete this work log.");
    }
  };

  const taskNames = Object.fromEntries(tasks.map((task) => [task.id, task.title]));
  const totalMinutes = logs.reduce((sum, log) => sum + log.duration_minutes, 0);

  return (
    <div className="work-logs-page">
      <header className="work-logs-heading">
        <div><h2>Daily Work Logs</h2><p>Record and review the time you spent on development work.</p></div>
        <button className="work-log-add" onClick={() => { resetForm(); setShowForm(true); }}><Plus size={18} /> Add work log</button>
      </header>

      {error && <div className="work-log-error" role="alert">{error}</div>}

      <div className="work-log-total">
        <span>Time recorded in these logs</span>
        <strong>{Math.floor(totalMinutes / 60)}h {totalMinutes % 60}m</strong>
      </div>

      {showForm && (
        <div className="work-log-overlay">
          <form className="work-log-form" onSubmit={submit}>
            <div className="work-log-form-heading">
              <h3>{editingId ? "Edit work log" : "Add work log"}</h3>
              <button type="button" onClick={resetForm} aria-label="Close"><X size={20} /></button>
            </div>
            <label>Task (optional)
              <select value={form.task_id} onChange={(event) => setForm({ ...form, task_id: event.target.value })}>
                <option value="">No task selected</option>
                {tasks.map((task) => <option key={task.id} value={task.id}>{task.title}</option>)}
              </select>
            </label>
            <div className="work-log-fields">
              <label>Date<input type="date" required value={form.work_date} onChange={(event) => setForm({ ...form, work_date: event.target.value })} /></label>
              <label>Minutes spent<input type="number" min="1" max="1440" required value={form.duration_minutes} onChange={(event) => setForm({ ...form, duration_minutes: event.target.value })} /></label>
            </div>
            <label>What did you work on?
              <textarea required maxLength={2000} value={form.summary} onChange={(event) => setForm({ ...form, summary: event.target.value })} placeholder="Write a short summary" />
            </label>
            <div className="work-log-form-actions">
              <button type="button" onClick={resetForm} disabled={saving}>Cancel</button>
              <button type="submit" disabled={saving}>{saving ? "Saving…" : editingId ? "Save changes" : "Save work log"}</button>
            </div>
          </form>
        </div>
      )}

      <div className="work-log-list">
        {loading ? <p>Loading work logs…</p> : logs.length ? logs.map((log) => (
          <article className="work-log-card" key={log.id}>
            <div className="work-log-card-main">
              <div className="work-log-date">{log.work_date}</div>
              <h3>{log.summary}</h3>
              <p>{log.duration_minutes} minutes{log.task_id ? ` · ${taskNames[log.task_id] || "Task"}` : " · No task linked"}</p>
            </div>
            <div className="work-log-actions">
              <button onClick={() => edit(log)} aria-label="Edit work log"><Pencil size={17} /></button>
              <button onClick={() => remove(log)} aria-label="Delete work log"><Trash2 size={17} /></button>
            </div>
          </article>
        )) : <div className="work-log-empty"><h3>No work logs yet</h3><p>Add a log to record the work you completed.</p></div>}
      </div>
    </div>
  );
}

export default WorkLogs;
