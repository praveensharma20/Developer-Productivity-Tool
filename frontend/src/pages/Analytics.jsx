import { useEffect, useMemo, useState } from "react";
import { Activity, BarChart3, CheckCircle2, Clock3, FolderKanban, RefreshCw } from "lucide-react";
import { dashboardAPI, projectAPI, taskAPI, workLogAPI } from "../services/api";
import "../styles/analytics.css";

const dayKey = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

function Analytics() {
  const [summary, setSummary] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [logs, setLogs] = useState([]);
  const [period, setPeriod] = useState(7);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const [summaryResponse, tasksResponse, projectsResponse, logsResponse] = await Promise.all([
        dashboardAPI.getSummary(),
        taskAPI.getAll(),
        projectAPI.getAll(),
        workLogAPI.getAll({ limit: 500 }),
      ]);
      setSummary(summaryResponse.data);
      setTasks(tasksResponse.data);
      setProjects(projectsResponse.data);
      setLogs(logsResponse.data);
    } catch (err) {
      setError(err.response?.data?.detail || "Could not load analytics. Check that the backend is running and you are signed in.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const analytics = useMemo(() => {
    const today = new Date();
    const start = new Date(today);
    start.setDate(today.getDate() - period + 1);
    start.setHours(0, 0, 0, 0);
    const startKey = dayKey(start);
    const endKey = dayKey(today);
    const recentLogs = logs.filter((log) => log.work_date >= startKey && log.work_date <= endKey);
    const minutes = recentLogs.reduce((total, log) => total + Number(log.duration_minutes || 0), 0);
    const days = Array.from({ length: period }, (_, index) => {
      const date = new Date(start);
      date.setDate(start.getDate() + index);
      const key = dayKey(date);
      return {
        key,
        label: period === 7
          ? date.toLocaleDateString(undefined, { weekday: "short" })
          : date.toLocaleDateString(undefined, { month: "short", day: "numeric" }),
        minutes: recentLogs.filter((log) => log.work_date === key)
          .reduce((total, log) => total + Number(log.duration_minutes || 0), 0),
      };
    });
    const maxMinutes = Math.max(60, ...days.map((day) => day.minutes));
    const statusCounts = tasks.reduce((counts, task) => {
      counts[task.status] = (counts[task.status] || 0) + 1;
      return counts;
    }, {});
    return { recentLogs, minutes, days, maxMinutes, statusCounts };
  }, [logs, tasks, period]);

  if (loading) return <div className="analytics-page"><p>Loading analytics…</p></div>;

  return (
    <div className="analytics-page">
      <header className="analytics-heading">
        <div><h1>Analytics</h1><p>Review recorded work time and project progress.</p></div>
        <button className="analytics-refresh" onClick={load}><RefreshCw size={16} /> Refresh</button>
      </header>

      {error && <div className="analytics-error" role="alert">{error}</div>}

      <div className="analytics-note">
        Project and task figures are shared workspace totals. Time and work-log figures are from your account. These measures describe recorded activity, not an employee performance rating.
      </div>

      <section className="analytics-cards" aria-label="Analytics summary">
        <article className="analytics-card"><FolderKanban /><span>Workspace projects</span><strong>{summary?.total_projects ?? projects.length}</strong></article>
        <article className="analytics-card"><CheckCircle2 /><span>Workspace tasks completed</span><strong>{summary?.completed_tasks ?? 0}</strong><small>of {summary?.total_tasks ?? tasks.length} tasks</small></article>
        <article className="analytics-card"><Clock3 /><span>Your logged time · {period} days</span><strong>{(analytics.minutes / 60).toFixed(1)}h</strong><small>{analytics.recentLogs.length} work logs</small></article>
        <article className="analytics-card"><Activity /><span>Your total recorded time</span><strong>{Number(summary?.logged_hours ?? 0).toFixed(1)}h</strong><small>Across saved work logs</small></article>
      </section>

      <section className="analytics-panel">
        <div className="analytics-panel-heading">
          <div><h2><BarChart3 size={19} /> Logged time</h2><p>Your work-log minutes by day</p></div>
          <select aria-label="Chart time range" value={period} onChange={(event) => setPeriod(Number(event.target.value))}>
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
          </select>
        </div>
        {analytics.recentLogs.length === 0 ? (
          <div className="analytics-empty">No work logs in this period yet. Add a daily work log to see activity here.</div>
        ) : (
          <div className={`analytics-chart ${period === 30 ? "analytics-chart-month" : ""}`} role="img" aria-label={`Logged minutes for the last ${period} days`}>
            {analytics.days.map((day) => (
              <div className="analytics-bar-column" key={day.key} title={`${day.key}: ${day.minutes} minutes`}>
                <span className="analytics-bar-value">{day.minutes ? `${day.minutes}m` : ""}</span>
                <div className="analytics-bar-track"><div className="analytics-bar" style={{ height: `${day.minutes ? Math.max(4, (day.minutes / analytics.maxMinutes) * 100) : 0}%` }} /></div>
                <span className="analytics-bar-label">{day.label}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="analytics-lower-grid">
        <div className="analytics-panel">
          <h2>Workspace task status</h2>
          <p>Shared task totals across the project</p>
          {[
            ["Pending", analytics.statusCounts.todo || 0],
            ["In progress", analytics.statusCounts.in_progress || 0],
            ["Completed", analytics.statusCounts.completed || 0],
          ].map(([label, count]) => (
            <div className="analytics-status-row" key={label}><span>{label}</span><strong>{count}</strong></div>
          ))}
        </div>
        <div className="analytics-panel">
          <h2>Recent work logs</h2>
          <p>Your latest recorded activity</p>
          {logs.slice(0, 5).length ? logs.slice(0, 5).map((log) => (
            <div className="analytics-log-row" key={log.id}>
              <div><strong>{log.summary}</strong><span>{log.work_date}</span></div>
              <b>{(Number(log.duration_minutes) / 60).toFixed(1)}h</b>
            </div>
          )) : <div className="analytics-empty">No work logs recorded yet.</div>}
        </div>
      </section>
    </div>
  );
}

export default Analytics;
