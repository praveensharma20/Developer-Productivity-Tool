
import { useState } from "react";
import {
  Plus,
  Search,
  FolderKanban,
  CalendarDays,
  Pencil,
  Trash2,
  X,
} from "lucide-react";
import "../styles/projects.css";

const initialProjects = [
  {
    id: 1,
    name: "AI Study Assistant",
    description: "A platform to help students learn and manage study materials.",
    status: "In Progress",
    progress: 70,
    deadline: "2026-12-25",
    members: 4,
  },
  {
    id: 2,
    name: "Developer Productivity Tool",
    description: "A workspace to manage projects, tasks and developer activities.",
    status: "In Progress",
    progress: 45,
    deadline: "2027-01-15",
    members: 2,
  },
  {
    id: 3,
    name: "CodeVault",
    description: "A secure application for storing and managing code snippets.",
    status: "Completed",
    progress: 100,
    deadline: "2026-11-30",
    members: 3,
  },
  {
    id: 4,
    name: "Portfolio Website",
    description: "A personal portfolio website showcasing projects and skills.",
    status: "On Hold",
    progress: 20,
    deadline: "2027-02-10",
    members: 1,
  },
];

function Projects() {
  const [projects, setProjects] = useState(initialProjects);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    status: "In Progress",
    progress: 0,
    deadline: "",
    members: 1,
  });

  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      status: "In Progress",
      progress: 0,
      deadline: "",
      members: 1,
    });
    setEditingId(null);
    setShowForm(false);
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (editingId) {
      setProjects((current) =>
        current.map((project) =>
          project.id === editingId
            ? { ...project, ...formData, progress: Number(formData.progress), members: Number(formData.members) }
            : project
        )
      );
    } else {
      setProjects((current) => [
        ...current,
        {
          ...formData,
          id: Date.now(),
          progress: Number(formData.progress),
          members: Number(formData.members),
        },
      ]);
    }

    resetForm();
  };

  const handleEdit = (project) => {
    setFormData({ ...project });
    setEditingId(project.id);
    setShowForm(true);
  };

  const handleDelete = (id) => {
    if (window.confirm("Are you sure you want to delete this project?")) {
      setProjects((current) =>
        current.filter((project) => project.id !== id)
      );
    }
  };

  const filteredProjects = projects.filter((project) => {
    const matchesSearch =
      project.name.toLowerCase().includes(search.toLowerCase()) ||
      project.description.toLowerCase().includes(search.toLowerCase());

    const matchesFilter =
      filter === "All" || project.status === filter;

    return matchesSearch && matchesFilter;
  });

  return (
    <div className="projects-page">
      <div className="projects-heading">
        <div>
          <h2>My Projects</h2>
          <p>Manage and track all your development projects.</p>
        </div>

        <button
          className="project-add-btn"
          onClick={() => {
            resetForm();
            setShowForm(true);
          }}
        >
          <Plus size={19} />
          New Project
        </button>
      </div>

      <div className="project-stats">
        <div className="project-stat-card">
          <FolderKanban size={23} />
          <div>
            <span>Total Projects</span>
            <h3>{projects.length}</h3>
          </div>
        </div>

        <div className="project-stat-card">
          <div className="stat-dot progress-dot"></div>
          <div>
            <span>In Progress</span>
            <h3>{projects.filter(p => p.status === "In Progress").length}</h3>
          </div>
        </div>

        <div className="project-stat-card">
          <div className="stat-dot completed-dot"></div>
          <div>
            <span>Completed</span>
            <h3>{projects.filter(p => p.status === "Completed").length}</h3>
          </div>
        </div>

        <div className="project-stat-card">
          <div className="stat-dot hold-dot"></div>
          <div>
            <span>On Hold</span>
            <h3>{projects.filter(p => p.status === "On Hold").length}</h3>
          </div>
        </div>
      </div>

      <div className="projects-toolbar">
        <div className="project-search">
          <Search size={19} />
          <input
            type="text"
            placeholder="Search projects..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="All">All Projects</option>
          <option value="In Progress">In Progress</option>
          <option value="Completed">Completed</option>
          <option value="On Hold">On Hold</option>
        </select>
      </div>

      {showForm && (
        <div className="project-form-overlay">
          <form className="project-form" onSubmit={handleSubmit}>
            <div className="project-form-header">
              <h3>{editingId ? "Edit Project" : "Create New Project"}</h3>
              <button type="button" onClick={resetForm}>
                <X size={21} />
              </button>
            </div>

            <label>Project Name</label>
            <input
              type="text"
              placeholder="Enter project name"
              value={formData.name}
              onChange={(e) =>
                setFormData({ ...formData, name: e.target.value })
              }
              required
            />

            <label>Description</label>
            <textarea
              placeholder="Enter project description"
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              required
            />

            <label>Status</label>
            <select
              value={formData.status}
              onChange={(e) =>
                setFormData({ ...formData, status: e.target.value })
              }
            >
              <option>In Progress</option>
              <option>Completed</option>
              <option>On Hold</option>
            </select>

            <label>Progress ({formData.progress}%)</label>
            <input
              type="range"
              min="0"
              max="100"
              value={formData.progress}
              onChange={(e) =>
                setFormData({ ...formData, progress: e.target.value })
              }
            />

            <label>Deadline</label>
            <input
              type="date"
              value={formData.deadline}
              onChange={(e) =>
                setFormData({ ...formData, deadline: e.target.value })
              }
              required
            />

            <label>Team Members</label>
            <input
              type="number"
              min="1"
              value={formData.members}
              onChange={(e) =>
                setFormData({ ...formData, members: e.target.value })
              }
              required
            />

            <div className="project-form-actions">
              <button type="button" className="cancel-btn" onClick={resetForm}>
                Cancel
              </button>
              <button type="submit" className="save-project-btn">
                {editingId ? "Update Project" : "Create Project"}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="projects-grid">
        {filteredProjects.length > 0 ? (
          filteredProjects.map((project) => (
            <div className="project-card" key={project.id}>
              <div className="project-card-top">
                <div className="project-icon">
                  <FolderKanban size={23} />
                </div>

                <span className={`project-status ${project.status.toLowerCase().replace(" ", "-")}`}>
                  {project.status}
                </span>
              </div>

              <h3>{project.name}</h3>
              <p className="project-description">{project.description}</p>

              <div className="project-progress-heading">
                <span>Progress</span>
                <strong>{project.progress}%</strong>
              </div>

              <div className="project-progress-bar">
                <div style={{ width: `${project.progress}%` }}></div>
              </div>

              <div className="project-card-details">
                <span>
                  <CalendarDays size={16} />
                  {project.deadline || "No deadline"}
                </span>
                <span>{project.members} Members</span>
              </div>

              <div className="project-card-actions">
                <button onClick={() => handleEdit(project)}>
                  <Pencil size={16} /> Edit
                </button>
                <button
                  className="delete-project-btn"
                  onClick={() => handleDelete(project.id)}
                >
                  <Trash2 size={16} /> Delete
                </button>
              </div>
            </div>
          ))
        ) : (
          <div className="no-projects">
            <FolderKanban size={35} />
            <h3>No projects found</h3>
            <p>Try another search or create a new project.</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default Projects;
