
import { useEffect, useState } from "react";
import {
  Plus,
  Search,
  CheckSquare,
  CalendarDays,
  Pencil,
  Trash2,
  X,
  CircleCheck,
  Clock,
} from "lucide-react";
import { taskAPI, projectAPI } from "../services/api";
import "../styles/tasks.css";

const emptyTask = {
  title: "",
  description: "",
  project_id: "",
  priority: "medium",
  status: "todo",
  due_date: "",
};

const displayStatus = (status) => {
  const statuses = {
    todo: "Pending",
    in_progress: "In Progress",
    completed: "Completed",
  };

  return statuses[status] || status;
};

function Tasks() {
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(emptyTask);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState("");

  const fetchData = async () => {
    try {
      setLoading(true);
      setError("");

      const [taskResponse, projectResponse] = await Promise.all([
        taskAPI.getAll(),
        projectAPI.getAll(),
      ]);

      setTasks(taskResponse.data);
      setProjects(projectResponse.data);
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to load tasks."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const resetForm = () => {
    setFormData(emptyTask);
    setEditingId(null);
    setShowForm(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");

      const taskData = {
        title: formData.title.trim(),
        description: formData.description.trim() || null,
        project_id: Number(formData.project_id),
        priority: formData.priority,
        status: formData.status,
        due_date: formData.due_date || null,
      };

      if (editingId) {
        await taskAPI.update(editingId, taskData);
      } else {
        await taskAPI.create({
          ...taskData,
          assignee_id: null,
        });
      }

      resetForm();
      await fetchData();
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to save the task."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (task) => {
    setFormData({
      title: task.title || "",
      description: task.description || "",
      project_id: String(task.project_id),
      priority: task.priority,
      status: task.status,
      due_date: task.due_date || "",
    });

    setEditingId(task.id);
    setError("");
    setShowForm(true);
  };

  const updateStatus = async (id, status) => {
    try {
      setError("");
      await taskAPI.update(id, { status });
      await fetchData();
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to update task status."
      );
    }
  };

  const handleDelete = async (task) => {
    if (!window.confirm(`Delete task “${task.title}”?`)) return;

    try {
      setDeletingId(task.id);
      setError("");
      await taskAPI.delete(task.id);
      await fetchData();
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to delete the task.");
    } finally {
      setDeletingId(null);
    }
  };

  const getProjectName = (projectId) => {
    const project = projects.find(
      (item) => item.id === projectId
    );

    return project?.name || "Unknown Project";
  };

  const filteredTasks = tasks.filter((task) => {
    const searchText = search.toLowerCase();
    const projectName = getProjectName(task.project_id).toLowerCase();

    const matchesSearch =
      (task.title || "").toLowerCase().includes(searchText) ||
      projectName.includes(searchText) ||
      (task.description || "").toLowerCase().includes(searchText);

    const matchesStatus =
      statusFilter === "All" ||
      displayStatus(task.status) === statusFilter;

    const matchesPriority =
      priorityFilter === "All" ||
      task.priority === priorityFilter.toLowerCase();

    return matchesSearch && matchesStatus && matchesPriority;
  });

  const completedCount = tasks.filter(
    (task) => task.status === "completed"
  ).length;

  const inProgressCount = tasks.filter(
    (task) => task.status === "in_progress"
  ).length;

  const pendingCount = tasks.filter(
    (task) => task.status === "todo"
  ).length;

  const formatDate = (date) => {
    if (!date) return "No due date";

    return new Date(`${date}T00:00:00`).toLocaleDateString();
  };

  return (
    <div className="tasks-page">
      <div className="tasks-heading">
        <div>
          <h2>My Tasks</h2>
          <p>Organize your work and track your daily progress.</p>
        </div>

        <button
          className="task-add-btn"
          onClick={() => {
            resetForm();
            setError("");
            setShowForm(true);
          }}
          disabled={projects.length === 0}
        >
          <Plus size={19} />
          New Task
        </button>
      </div>

      {error && (
        <div className="task-error">
          {error}
        </div>
      )}

      <div className="task-stats">
        <div className="task-stat-card">
          <CheckSquare size={23} />
          <div>
            <span>Total Tasks</span>
            <h3>{tasks.length}</h3>
          </div>
        </div>

        <div className="task-stat-card">
          <Clock size={23} color="#818cf8" />
          <div>
            <span>In Progress</span>
            <h3>{inProgressCount}</h3>
          </div>
        </div>

        <div className="task-stat-card">
          <CircleCheck size={23} color="#22c55e" />
          <div>
            <span>Completed</span>
            <h3>{completedCount}</h3>
          </div>
        </div>

        <div className="task-stat-card">
          <CalendarDays size={23} color="#f59e0b" />
          <div>
            <span>Pending</span>
            <h3>{pendingCount}</h3>
          </div>
        </div>
      </div>

      <div className="tasks-toolbar">
        <div className="task-search">
          <Search size={19} />
          <input
            type="text"
            placeholder="Search tasks or projects..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="All">All Statuses</option>
          <option value="Pending">Pending</option>
          <option value="In Progress">In Progress</option>
          <option value="Completed">Completed</option>
        </select>

        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
        >
          <option value="All">All Priorities</option>
          <option value="High">High Priority</option>
          <option value="Medium">Medium Priority</option>
          <option value="Low">Low Priority</option>
        </select>
      </div>

      {showForm && (
        <div className="task-form-overlay">
          <form className="task-form" onSubmit={handleSubmit}>
            <div className="task-form-header">
              <h3>{editingId ? "Edit Task" : "Create New Task"}</h3>

              <button type="button" onClick={resetForm}>
                <X size={21} />
              </button>
            </div>

            <label>Task Title</label>
            <input
              type="text"
              placeholder="Enter task title"
              maxLength={160}
              value={formData.title}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  title: e.target.value,
                })
              }
              required
            />

            <label>Description</label>
            <textarea
              placeholder="Describe the task"
              value={formData.description}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  description: e.target.value,
                })
              }
            />

            <label>Project</label>
            <select
              value={formData.project_id}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  project_id: e.target.value,
                })
              }
              required
            >
              <option value="">Select a project</option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </select>

            <label>Priority</label>
            <select
              value={formData.priority}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  priority: e.target.value,
                })
              }
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>

            <label>Status</label>
            <select
              value={formData.status}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  status: e.target.value,
                })
              }
            >
              <option value="todo">Pending</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
            </select>

            <label>Due Date (Optional)</label>
            <input
              type="date"
              value={formData.due_date}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  due_date: e.target.value,
                })
              }
            />

            <div className="task-form-actions">
              <button
                type="button"
                className="task-cancel-btn"
                onClick={resetForm}
                disabled={saving}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="task-save-btn"
                disabled={saving || projects.length === 0}
              >
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Update Task"
                    : "Create Task"}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="tasks-list">
        {loading ? (
          <div className="no-tasks">
            <p>Loading tasks...</p>
          </div>
        ) : filteredTasks.length > 0 ? (
          filteredTasks.map((task) => (
            <div className="task-card" key={task.id}>
              <div className="task-card-main">
                <div className="task-card-icon">
                  <CheckSquare size={21} />
                </div>

                <div className="task-card-info">
                  <h3>{task.title}</h3>
                  <p>{task.description || "No description provided."}</p>
                  <span className="task-project-name">
                    {getProjectName(task.project_id)}
                  </span>
                </div>
              </div>

              <div className="task-card-meta">
                <span
                  className={`task-priority ${task.priority}`}
                >
                  {task.priority.charAt(0).toUpperCase() +
                    task.priority.slice(1)}
                </span>

                <select
                  className={`task-status ${displayStatus(task.status)
                    .toLowerCase()
                    .replace(" ", "-")}`}
                  value={task.status}
                  onChange={(e) =>
                    updateStatus(task.id, e.target.value)
                  }
                  aria-label={`Status for ${task.title}`}
                >
                  <option value="todo">Pending</option>
                  <option value="in_progress">In Progress</option>
                  <option value="completed">Completed</option>
                </select>

                <span className="task-due-date">
                  <CalendarDays size={15} />
                  {formatDate(task.due_date)}
                </span>

                <div className="task-actions">
                  <button
                    onClick={() => handleEdit(task)}
                    aria-label="Edit task"
                  >
                    <Pencil size={17} />
                  </button>

                  <button
                    className="task-delete-btn"
                    onClick={() => handleDelete(task)}
                    disabled={deletingId === task.id}
                    aria-label={`Delete task ${task.title}`}
                    title="Delete task"
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="no-tasks">
            <CheckSquare size={35} />
            <h3>No tasks found</h3>
            <p>Try changing your filters or create a new task.</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default Tasks;
