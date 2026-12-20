import { useEffect, useMemo, useState } from "react";
import { Download, FileText, Printer, RefreshCw } from "lucide-react";
import { dashboardAPI, taskAPI, workLogAPI } from "../services/api";
import "../styles/reports.css";

const dateKey = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const getRange = (period) => {
  const end = new Date();
  const start = new Date(end);
  if (period === "daily") start.setHours(0, 0, 0, 0);
  if (period === "weekly") start.setDate(end.getDate() - 6);
  if (period === "monthly") start.setDate(1);
  return { startDate: dateKey(start), endDate: dateKey(end) };
};

const csvCell = (value) => `"${String(value ?? "").replaceAll('"', '""')}"`;

function Reports() {
  const [period, setPeriod] = useState("weekly");
  const [summary, setSummary] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const range = useMemo(() => getRange(period), [period]);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const [summaryResponse, tasksResponse, logsResponse] = await Promise.all([
        dashboardAPI.getSummary(),
        taskAPI.getAll(),
        workLogAPI.getAll({ start_date: range.startDate, end_date: range.endDate, limit: 500 }),
      ]);
      setSummary(summaryResponse.data);
      setTasks(tasksResponse.data);
      setLogs(logsResponse.data);
    } catch (err) {
      setError(err.response?.data?.detail || "Could not generate the report. Check your login and backend connection.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [range.startDate, range.endDate]);

  const totalMinutes = logs.reduce((total, log) => total + Number(log.duration_minutes || 0), 0);
  const completedTasks = tasks.filter((task) => task.status === "completed").length;
  const periodLabel = period === "daily" ? "Daily" : period === "weekly" ? "Weekly" : "Monthly";
  const taskNames = Object.fromEntries(tasks.map((task) => [task.id, task.title]));

  const downloadCsv = () => {
    const rows = [
      ["Developer Productivity Tool - Work Report"],
      ["Report period", periodLabel],
      ["Start date", range.startDate],
      ["End date", range.endDate],
      ["Work logs", logs.length],
      ["Logged minutes", totalMinutes],
      ["Logged hours", (totalMinutes / 60).toFixed(2)],
      ["Workspace tasks completed (current snapshot)", completedTasks],
      [],
      ["Work date", "Task", "Minutes", "Summary"],
      ...logs.map((log) => [log.work_date, taskNames[log.task_id] || (log.task_id ? `Task ${log.task_id}` : "No task linked"), log.duration_minutes, log.summary]),
    ];
    const content = rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([`\uFEFF${content}`], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `developer-productivity-${period}-${range.startDate}-to-${range.endDate}.csv`;
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="reports-page">
      <header className="reports-heading">
        <div><h1>Reports</h1><p>Review your work logs and download a period report.</p></div>
        <button className="reports-refresh" onClick={load} disabled={loading}><RefreshCw size={16} /> Refresh</button>
      </header>

      {error && <div className="reports-error" role="alert">{error}</div>}

      <section className="reports-panel reports-controls">
        <label htmlFor="report-period">Report period</label>
        <select id="report-period" value={period} onChange={(event) => setPeriod(event.target.value)}>
          <option value="daily">Today</option>
          <option value="weekly">Last 7 days</option>
          <option value="monthly">This month</option>
        </select>
        <span>{range.startDate} to {range.endDate}</span>
        <div className="reports-actions">
          <button onClick={() => window.print()} disabled={loading}><Printer size={16} /> Print</button>
          <button className="reports-download" onClick={downloadCsv} disabled={loading || Boolean(error)}><Download size={16} /> Download CSV</button>
        </div>
      </section>

      {loading ? <div className="reports-panel reports-empty">Preparing report…</div> : (
        <>
          <section className="reports-summary">
            <article className="reports-panel"><span>Work logs in period</span><strong>{logs.length}</strong></article>
            <article className="reports-panel"><span>Your recorded time</span><strong>{Math.floor(totalMinutes / 60)}h {totalMinutes % 60}m</strong></article>
            <article className="reports-panel"><span>Workspace tasks completed</span><strong>{completedTasks} <small>of {summary?.total_tasks ?? tasks.length}</small></strong></article>
          </section>

          <section className="reports-panel reports-table-panel">
            <h2><FileText size={18} /> Work log details</h2>
            <p>Work logs are personal to your account. Task totals are a current shared-workspace snapshot.</p>
            {logs.length ? (
              <div className="reports-table-wrap"><table className="reports-table">
                <thead><tr><th>Date</th><th>Task</th><th>Summary</th><th>Time</th></tr></thead>
                <tbody>{logs.map((log) => (
                  <tr key={log.id}>
                    <td>{log.work_date}</td>
                    <td>{taskNames[log.task_id] || (log.task_id ? `Task ${log.task_id}` : "No task linked")}</td>
                    <td>{log.summary}</td>
                    <td>{(Number(log.duration_minutes) / 60).toFixed(1)}h</td>
                  </tr>
                ))}</tbody>
              </table></div>
            ) : <div className="reports-empty">No work logs were recorded during this period.</div>}
          </section>
        </>
      )}
    </div>
  );
}

export default Reports;
