import { useEffect, useState } from "react";
import {
  FolderKanban,
  CheckCircle2,
  Clock3,
  ListTodo,
  ArrowUpRight,
  ArrowRight,
  MoreHorizontal,
  CircleDot,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { dashboardAPI, productivityAPI, projectAPI, taskAPI, workLogAPI } from "../services/api";
import "../styles/dashboard.css";

const statusLabel = (status) => ({
  active: "In Progress",
  on_hold: "On Hold",
  todo: "Pending",
  in_progress: "In Progress",
  completed: "Completed",
}[status] || status || "Unknown");

const statusColor = (status) => ({
  active: "blue",
  on_hold: "purple",
  todo: "orange",
  in_progress: "blue",
  completed: "green",
}[status] || "blue");

function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState({ summary: null, projects: [], tasks: [], workLogs: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [predictionInput, setPredictionInput] = useState({
    Job_Role: "Software Developer",
    Experience_Years: "3",
    Company_Size: "Medium",
    Work_Hours_Per_Day: "8",
    Meetings_Per_Day: "3",
    Internet_Speed_Mbps: "100",
    Work_Environment: "Hybrid",
  });
  const [prediction, setPrediction] = useState(null);
  const [predictionLoading, setPredictionLoading] = useState(false);
  const [predictionError, setPredictionError] = useState("");

  useEffect(() => {
    let mounted = true;

    const loadDashboard = async () => {
      try {
        setLoading(true);
        setError("");
        const [summaryRes, projectsRes, tasksRes, logsRes] = await Promise.all([
          dashboardAPI.getSummary(),
          projectAPI.getAll(),
          taskAPI.getAll(),
          workLogAPI.getAll({ limit: 5 }),
        ]);

        if (mounted) {
          setData({
            summary: summaryRes.data,
            projects: projectsRes.data,
            tasks: tasksRes.data,
            workLogs: logsRes.data,
          });
        }
      } catch (err) {
        if (mounted) {
          setError(
            err.response?.status === 401
              ? "Please log in again to view your dashboard."
              : err.response?.data?.detail || "Could not load dashboard data. Check that the backend is running, then refresh."
          );
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };

    loadDashboard();
    return () => { mounted = false; };
  }, []);

  const { summary, projects, tasks, workLogs } = data;
  const stats = summary ? [
    { title: "Total Projects", value: summary.total_projects, change: `${summary.active_projects} active`, icon: FolderKanban, color: "purple" },
    { title: "Completed Tasks", value: summary.completed_tasks, change: `of ${summary.total_tasks} tasks`, icon: CheckCircle2, color: "green" },
    { title: "Tasks In Progress", value: summary.in_progress_tasks + summary.todo_tasks, change: `${summary.todo_tasks} pending`, icon: ListTodo, color: "orange" },
    { title: "Hours Logged", value: `${Number(summary.logged_hours).toFixed(1)}h`, change: "Your work logs", icon: Clock3, color: "blue" },
  ] : [];
  const completion = summary?.total_tasks
    ? Math.round((summary.completed_tasks / summary.total_tasks) * 100)
    : 0;

  const recentProjects = projects.slice(0, 3).map((project) => {
    const projectTasks = tasks.filter((task) => task.project_id === project.id);
    const completed = projectTasks.filter((task) => task.status === "completed").length;
    const progress = projectTasks.length ? Math.round((completed / projectTasks.length) * 100) : 0;
    return { ...project, progress, color: statusColor(project.status) };
  });

  const projectNames = Object.fromEntries(projects.map((project) => [project.id, project.name]));

  const requestPrediction = async (event) => {
    event.preventDefault();
    setPredictionLoading(true);
    setPredictionError("");
    setPrediction(null);
    try {
      const payload = {
        ...predictionInput,
        Experience_Years: Number(predictionInput.Experience_Years),
        Work_Hours_Per_Day: Number(predictionInput.Work_Hours_Per_Day),
        Meetings_Per_Day: Number(predictionInput.Meetings_Per_Day),
        Internet_Speed_Mbps: Number(predictionInput.Internet_Speed_Mbps),
      };
      const response = await productivityAPI.predictScore(payload);
      setPrediction(response.data);
    } catch (err) {
      setPredictionError(
        err.response?.data?.detail || "Could not calculate the estimate. Check that the backend and trained model are available."
      );
    } finally {
      setPredictionLoading(false);
    }
  };

  return (
    <div className="dashboard-page">
      <div className="dashboard-welcome">
        <div>
          <h1>Welcome back, {user?.full_name || "Developer"}!</h1>
          <p>Here is an overview of your development work.</p>
        </div>
        <div className="dashboard-date">
          <Clock3 size={17} />
          My Workspace
        </div>
      </div>

      {error && <div role="alert" className="dashboard-error">{error}</div>}

      <section className="stats-grid" aria-label="Dashboard statistics">
        {loading && !summary ? <p>Loading dashboard…</p> : stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div className="stat-card" key={stat.title}>
              <div className="stat-top">
                <div className={`stat-icon ${stat.color}`}><Icon size={22} /></div>
                <MoreHorizontal size={20} className="stat-more" />
              </div>
              <h3>{stat.title}</h3>
              <div className="stat-bottom"><strong>{stat.value}</strong><span>{stat.change}</span></div>
            </div>
          );
        })}
      </section>

      <section className="dashboard-middle">
        <div className="dashboard-panel projects-panel">
          <div className="panel-header">
            <div><h2>Projects</h2><p>Project progress based on completed tasks</p></div>
            <a href="/projects">View all <ArrowRight size={15} /></a>
          </div>
          <div className="project-list">
            {loading ? <p>Loading projects…</p> : recentProjects.length ? recentProjects.map((project) => (
              <div className="project-item" key={project.id}>
                <div className="project-info">
                  <div className={`project-symbol ${project.color}`}><FolderKanban size={19} /></div>
                  <div className="project-name">
                    <h3>{project.name}</h3>
                    <span>{project.description || "No description"}</span>
                  </div>
                  <span className={`project-status ${project.color}`}>{statusLabel(project.status)}</span>
                </div>
                <div className="project-progress-info"><span>Task completion</span><strong>{project.progress}%</strong></div>
                <div className="progress-track"><div className={`progress-fill ${project.color}`} style={{ width: `${project.progress}%` }} /></div>
              </div>
            )) : <p>No projects yet.</p>}
          </div>
        </div>

        <div className="dashboard-panel tasks-panel">
          <div className="panel-header">
            <div><h2>Recent Tasks</h2><p>Latest tasks from the workspace</p></div>
            <a href="/tasks">View all <ArrowRight size={15} /></a>
          </div>
          <div className="task-list">
            {loading ? <p>Loading tasks…</p> : tasks.slice(0, 4).length ? tasks.slice(0, 4).map((task) => (
              <div className="task-item" key={task.id}>
                <div className="task-details">
                  <CircleDot size={17} />
                  <div><h3>{task.title}</h3><span>{projectNames[task.project_id] || "Project"}</span></div>
                </div>
                <div className="task-labels">
                  <span className={`priority ${task.priority}`}>{task.priority}</span>
                  <span className={`task-status ${task.status === "todo" ? "pending" : task.status.replace("_", "-")}`}>{statusLabel(task.status)}</span>
                </div>
              </div>
            )) : <p>No tasks yet.</p>}
          </div>
        </div>
      </section>

      <section className="dashboard-bottom">
        <div className="dashboard-panel activity-panel">
          <div className="panel-header"><div><h2>Recent Work Logs</h2><p>Your latest saved work summaries</p></div><MoreHorizontal size={21} /></div>
          <div className="activity-list">
            {loading ? <p>Loading work logs…</p> : workLogs.length ? workLogs.map((log) => (
              <div className="activity-item" key={log.id}>
                <div className="activity-dot blue" />
                <div><h3>{log.summary}</h3><span>{log.work_date} · {log.duration_minutes} minutes</span></div>
              </div>
            )) : <p>No work logs saved yet.</p>}
          </div>
        </div>

        <div className="dashboard-panel productivity-panel">
          <div className="panel-header"><div><h2>Task Completion</h2><p>Completed tasks across the workspace</p></div><ArrowUpRight size={20} /></div>
          <div className="productivity-value"><strong>{completion}%</strong><span>{summary?.completed_tasks || 0} of {summary?.total_tasks || 0} tasks completed</span></div>
          <div className="weekly-progress"><div style={{ width: `${completion}%` }} /></div>
          <p className="productivity-message">This is task completion progress, not an employee productivity rating.</p>
        </div>
      </section>

      <section className="dashboard-panel prediction-panel">
        <div className="panel-header">
          <div><h2>Productivity Score Demo</h2><p>Try an illustrative score from work-pattern details</p></div>
        </div>
        <form className="prediction-form" onSubmit={requestPrediction}>
          {[
            ["Job_Role", "Job role", "text"],
            ["Experience_Years", "Experience (years)", "number"],
            ["Company_Size", "Company size", "text"],
            ["Work_Hours_Per_Day", "Work hours per day", "number"],
            ["Meetings_Per_Day", "Meetings per day", "number"],
            ["Internet_Speed_Mbps", "Internet speed (Mbps)", "number"],
            ["Work_Environment", "Work environment", "text"],
          ].map(([name, label, type]) => (
            <label key={name}>
              {label}
              <input
                type={type}
                min={type === "number" ? "0" : undefined}
                step={type === "number" ? "any" : undefined}
                required
                value={predictionInput[name]}
                onChange={(event) => setPredictionInput({ ...predictionInput, [name]: event.target.value })}
              />
            </label>
          ))}
          <button type="submit" disabled={predictionLoading || loading}>
            {predictionLoading ? "Calculating…" : "Estimate score"}
          </button>
        </form>
        {predictionError && <p className="dashboard-error" role="alert">{predictionError}</p>}
        {prediction && (
          <div className="prediction-result" role="status">
            <strong>Estimated score: {Number(prediction.predicted_productivity_score).toFixed(2)}</strong>
            <p>{prediction.note}</p>
          </div>
        )}
      </section>
    </div>
  );
}

export default Dashboard;
