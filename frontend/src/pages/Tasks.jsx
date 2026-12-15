
import { useState } from "react";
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
import "../styles/tasks.css";

const initialTasks = [
  {
    id: 1,
    title: "Build authentication UI",
    description: "Create login and registration screens.",
    project: "Developer Productivity Tool",
    priority: "High",
    status: "In Progress",
    dueDate: "2026-12-20",
  },
  {
    id: 2,
    title: "Create dashboard layout",
    description: "Build responsive sidebar, navbar and dashboard.",
    project: "Developer Productivity Tool",
    priority: "Medium",
    status: "Pending",
    dueDate: "2026-12-22",
  },
  {
    id: 3,
    title: "Design project cards",
    description: "Create reusable project cards and progress bars.",
    project: "Developer Productivity Tool",
    priority: "Low",
    status: "Completed",
    dueDate: "2026-12-14",
  },
  {
    id: 4,
    title: "Create reusable components",
    description: "Build reusable buttons, inputs and modal components.",
    project: "AI Study Assistant",
    priority: "High",
    status: "In Progress",
    dueDate: "2026-12-24",
  },
  {
    id: 5,
    title: "Prepare API integration",
    description: "Coordinate with backend developer for API integration.",
    project: "AI Study Assistant",
    priority: "Medium",
    status: "Pending",
    dueDate: "2026-12-28",
  },
];

const emptyTask = {
  title: "",
  description: "",
  project: "Developer Productivity Tool",
  priority: "Medium",
  status: "Pending",
  dueDate: "",
};

function Tasks() {
  const [tasks, setTasks] = useState(initialTasks);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(emptyTask);

  const resetForm = () => {
    setFormData(emptyTask);
    setEditingId(null);
    setShowForm(false);
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (editingId) {
      setTasks((current) =>
        current.map((task) =>
          task.id === editingId ? { ...task, ...formData } : task
        )
      );
    } else {
      setTasks((current) => [
        ...current,
        { ...formData, id: Date.now() },
      ]);
    }

    resetForm();
  };

  const handleEdit = (task) => {
    setFormData({ ...task });
    setEditingId(task.id);
    setShowForm(true);
  };

  const handleDelete = (id) => {
    if (window.confirm("Are you sure you want to delete this task?")) {
      setTasks((current) => current.filter((task) => task.id !== id));
    }
  };

  const updateStatus = (id, status) => {
    setTasks((current) =>
      current.map((task) =>
        task.id === id ? { ...task, status } : task
      )
    );
  };

  const filteredTasks = tasks.filter((task) => {
    const searchText = search.toLowerCase();

    const matchesSearch =
      task.title.toLowerCase().includes(searchText) ||
      task.project.toLowerCase().includes(searchText) ||
      task.description.toLowerCase().includes(searchText);

    const matchesStatus =
      statusFilter === "All" || task.status === statusFilter;

    const matchesPriority =
      priorityFilter === "All" || task.priority === priorityFilter;

    return matchesSearch && matchesStatus && matchesPriority;
  });

  const completedCount = tasks.filter(
    (task) => task.status === "Completed"
  ).length;

  const inProgressCount = tasks.filter(
    (task) => task.status === "In Progress"
  ).length;

  const pendingCount = tasks.filter(
    (task) => task.status === "Pending"
  ).length;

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
            setShowForm(true);
          }}
        >
          <Plus size={19} />
          New Task
        </button>
      </div>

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
              value={formData.title}
              onChange={(e) =>
                setFormData({ ...formData, title: e.target.value })
              }
              required
            />

            <label>Description</label>
            <textarea
              placeholder="Describe the task"
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
            />

            <label>Project</label>
            <select
              value={formData.project}
              onChange={(e) =>
                setFormData({ ...formData, project: e.target.value })
              }
            >
              <option>Developer Productivity Tool</option>
              <option>AI Study Assistant</option>
              <option>CodeVault</option>
              <option>Portfolio Website</option>
            </select>

            <label>Priority</label>
            <select
              value={formData.priority}
              onChange={(e) =>
                setFormData({ ...formData, priority: e.target.value })
              }
            >
              <option>Low</option>
              <option>Medium</option>
              <option>High</option>
            </select>

            <label>Status</label>
            <select
              value={formData.status}
              onChange={(e) =>
                setFormData({ ...formData, status: e.target.value })
              }
            >
              <option>Pending</option>
              <option>In Progress</option>
              <option>Completed</option>
            </select>

            <label>Due Date</label>
            <input
              type="date"
              value={formData.dueDate}
              onChange={(e) =>
                setFormData({ ...formData, dueDate: e.target.value })
              }
              required
            />

            <div className="task-form-actions">
              <button
                type="button"
                className="task-cancel-btn"
                onClick={resetForm}
              >
                Cancel
              </button>

              <button type="submit" className="task-save-btn">
                {editingId ? "Update Task" : "Create Task"}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="tasks-list">
        {filteredTasks.length > 0 ? (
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
                    {task.project}
                  </span>
                </div>
              </div>

              <div className="task-card-meta">
                <span className={`task-priority ${task.priority.toLowerCase()}`}>
                  {task.priority}
                </span>

                <select
                  className={`task-status ${task.status.toLowerCase().replace(" ", "-")}`}
                  value={task.status}
                  onChange={(e) => updateStatus(task.id, e.target.value)}
                  aria-label={`Status for ${task.title}`}
                >
                  <option>Pending</option>
                  <option>In Progress</option>
                  <option>Completed</option>
                </select>

                <span className="task-due-date">
                  <CalendarDays size={15} />
                  {task.dueDate || "No due date"}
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
                    onClick={() => handleDelete(task.id)}
                    aria-label="Delete task"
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
