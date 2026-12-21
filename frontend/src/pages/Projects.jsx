
import { useEffect, useState } from "react";
import {
  Plus,
  Search,
  FolderKanban,
  CalendarDays,
  Pencil,
  Trash2,
  X,
  MessageSquare,
  Paperclip,
  Download,
} from "lucide-react";
import { projectAPI } from "../services/api";
import "../styles/projects.css";

const toDisplayStatus = (status) => {
  const statuses = {
    active: "In Progress",
    completed: "Completed",
    on_hold: "On Hold",
  };

  return statuses[status] || "In Progress";
};

const toApiStatus = (status) => {
  const statuses = {
    "In Progress": "active",
    Completed: "completed",
    "On Hold": "on_hold",
  };

  return statuses[status] || "active";
};

function Projects() {
  const [projects, setProjects] = useState([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState("");
  const [collaborationProject, setCollaborationProject] = useState(null);
  const [comments, setComments] = useState([]);
  const [attachments, setAttachments] = useState([]);
  const [commentDraft, setCommentDraft] = useState("");
  const [collaborationError, setCollaborationError] = useState("");
  const [collaborationBusy, setCollaborationBusy] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    status: "In Progress",
  });

  const fetchProjects = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await projectAPI.getAll();
      setProjects(response.data);
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to load projects."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  const openCollaboration = async (project) => {
    setCollaborationProject(project);
    setComments([]);
    setAttachments([]);
    setCollaborationError("");
    try {
      const [commentResponse, attachmentResponse] = await Promise.all([
        projectAPI.comments(project.id),
        projectAPI.attachments(project.id),
      ]);
      setComments(commentResponse.data);
      setAttachments(attachmentResponse.data);
    } catch (err) {
      setCollaborationError(err.response?.data?.detail || "Could not load project collaboration.");
    }
  };

  const addComment = async (event) => {
    event.preventDefault();
    if (!collaborationProject || !commentDraft.trim()) return;
    setCollaborationBusy(true);
    setCollaborationError("");
    try {
      const response = await projectAPI.addComment(collaborationProject.id, commentDraft.trim());
      setComments((current) => [...current, response.data]);
      setCommentDraft("");
    } catch (err) {
      setCollaborationError(err.response?.data?.detail || "Could not post the comment.");
    } finally {
      setCollaborationBusy(false);
    }
  };

  const uploadFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !collaborationProject) return;
    setCollaborationBusy(true);
    setCollaborationError("");
    try {
      const response = await projectAPI.uploadAttachment(collaborationProject.id, file);
      setAttachments((current) => [response.data, ...current]);
    } catch (err) {
      setCollaborationError(err.response?.data?.detail || "Could not upload the file.");
    } finally {
      setCollaborationBusy(false);
    }
  };

  const downloadFile = async (attachment) => {
    try {
      const response = await projectAPI.downloadAttachment(collaborationProject.id, attachment.id);
      const url = URL.createObjectURL(response.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = attachment.filename;
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      setCollaborationError("Could not download the file.");
    }
  };

  const removeComment = async (comment) => {
    try {
      await projectAPI.deleteComment(collaborationProject.id, comment.id);
      setComments((current) => current.filter((item) => item.id !== comment.id));
    } catch (err) {
      setCollaborationError(err.response?.data?.detail || "Could not remove the comment.");
    }
  };

  const removeFile = async (attachment) => {
    try {
      await projectAPI.deleteAttachment(collaborationProject.id, attachment.id);
      setAttachments((current) => current.filter((item) => item.id !== attachment.id));
    } catch (err) {
      setCollaborationError(err.response?.data?.detail || "Could not remove the file.");
    }
  };

  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      status: "In Progress",
    });
    setEditingId(null);
    setShowForm(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");

      const projectData = {
        name: formData.name.trim(),
        description: formData.description.trim() || null,
        status: toApiStatus(formData.status),
      };

      if (editingId) {
        await projectAPI.update(editingId, projectData);
      } else {
        await projectAPI.create({
          ...projectData,
          owner_id: null,
        });
      }

      resetForm();
      await fetchProjects();
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to save the project."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (project) => {
    setFormData({
      name: project.name || "",
      description: project.description || "",
      status: toDisplayStatus(project.status),
    });

    setEditingId(project.id);
    setError("");
    setShowForm(true);
  };

  const handleDelete = async (project) => {
    const confirmed = window.confirm(
      `Delete “${project.name}”? Its tasks will also be deleted. Existing work logs will remain but will no longer link to those tasks.`
    );
    if (!confirmed) return;

    try {
      setDeletingId(project.id);
      setError("");
      await projectAPI.delete(project.id);
      await fetchProjects();
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to delete the project.");
    } finally {
      setDeletingId(null);
    }
  };

  const formatDate = (date) => {
    if (!date) return "Not available";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Not available";
    }

    return parsedDate.toLocaleDateString();
  };

  const filteredProjects = projects.filter((project) => {
    const name = (project.name || "").toLowerCase();
    const description = (project.description || "").toLowerCase();
    const searchText = search.toLowerCase();

    const matchesSearch =
      name.includes(searchText) ||
      description.includes(searchText);

    const matchesFilter =
      filter === "All" ||
      toDisplayStatus(project.status) === filter;

    return matchesSearch && matchesFilter;
  });

  const inProgressCount = projects.filter(
    (project) => project.status === "active"
  ).length;

  const completedCount = projects.filter(
    (project) => project.status === "completed"
  ).length;

  const onHoldCount = projects.filter(
    (project) => project.status === "on_hold"
  ).length;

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
            setError("");
            setShowForm(true);
          }}
        >
          <Plus size={19} />
          New Project
        </button>
      </div>

      {error && (
        <div className="project-error">
          {error}
        </div>
      )}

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
            <h3>{inProgressCount}</h3>
          </div>
        </div>

        <div className="project-stat-card">
          <div className="stat-dot completed-dot"></div>
          <div>
            <span>Completed</span>
            <h3>{completedCount}</h3>
          </div>
        </div>

        <div className="project-stat-card">
          <div className="stat-dot hold-dot"></div>
          <div>
            <span>On Hold</span>
            <h3>{onHoldCount}</h3>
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
              maxLength={120}
              value={formData.name}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  name: e.target.value,
                })
              }
              required
            />

            <label>Description</label>
            <textarea
              placeholder="Enter project description"
              value={formData.description}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  description: e.target.value,
                })
              }
            />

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
              <option>In Progress</option>
              <option>Completed</option>
              <option>On Hold</option>
            </select>

            <div className="project-form-actions">
              <button
                type="button"
                className="cancel-btn"
                onClick={resetForm}
                disabled={saving}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="save-project-btn"
                disabled={saving}
              >
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Update Project"
                    : "Create Project"}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="projects-grid">
        {loading ? (
          <div className="no-projects">
            <p>Loading projects...</p>
          </div>
        ) : filteredProjects.length > 0 ? (
          filteredProjects.map((project) => {
            const displayStatus = toDisplayStatus(project.status);

            return (
              <div className="project-card" key={project.id}>
                <div className="project-card-top">
                  <div className="project-icon">
                    <FolderKanban size={23} />
                  </div>

                  <span
                    className={`project-status ${displayStatus
                      .toLowerCase()
                      .replace(" ", "-")}`}
                  >
                    {displayStatus}
                  </span>
                </div>

                <h3>{project.name}</h3>

                <p className="project-description">
                  {project.description || "No description provided."}
                </p>

                <div className="project-card-details">
                  <span>
                    <CalendarDays size={16} />
                    Created: {formatDate(project.created_at)}
                  </span>
                </div>

                <div className="project-card-actions">
                  <button onClick={() => openCollaboration(project)}><MessageSquare size={16} /> Collaborate</button>
                  <button onClick={() => handleEdit(project)}>
                    <Pencil size={16} /> Edit
                  </button>

                  <button
                    className="delete-project-btn"
                    onClick={() => handleDelete(project)}
                    disabled={deletingId === project.id}
                    aria-label={`Delete project ${project.name}`}
                  >
                    <Trash2 size={16} />{" "}
                    {deletingId === project.id ? "Deleting..." : "Delete"}
                  </button>
                </div>
              </div>
            );
          })
        ) : (
          <div className="no-projects">
            <FolderKanban size={35} />
            <h3>No projects found</h3>
            <p>Try another search or create a new project.</p>
          </div>
        )}
      </div>

      {collaborationProject && (
        <div className="project-form-overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) setCollaborationProject(null); }}>
          <section className="project-form collaboration-dialog" role="dialog" aria-modal="true" aria-labelledby="collaboration-title">
            <div className="project-form-header"><h3 id="collaboration-title">{collaborationProject.name} · Collaboration</h3><button type="button" aria-label="Close collaboration" onClick={() => setCollaborationProject(null)}><X size={21} /></button></div>
            {collaborationError && <p className="project-error" role="alert">{collaborationError}</p>}
            <h4>Project discussion</h4>
            <form className="collaboration-comment-form" onSubmit={addComment}>
              <textarea value={commentDraft} onChange={(event) => setCommentDraft(event.target.value)} maxLength={5000} placeholder="Share an update or ask a question..." required />
              <button className="save-project-btn" disabled={collaborationBusy || !commentDraft.trim()}>{collaborationBusy ? "Saving..." : "Post comment"}</button>
            </form>
            <div className="collaboration-comments">{comments.length ? comments.map((comment) => <article key={comment.id}><strong>{comment.author_name}</strong><time>{new Date(comment.created_at).toLocaleString()}</time><p>{comment.body}</p><button type="button" className="collaboration-delete" aria-label={`Delete comment by ${comment.author_name}`} onClick={() => removeComment(comment)}><Trash2 size={14} /></button></article>) : <p>No discussion yet.</p>}</div>
            <div className="collaboration-files-heading"><h4><Paperclip size={17} /> Shared files</h4><label className="save-project-btn">Add file<input type="file" onChange={uploadFile} disabled={collaborationBusy} /></label></div>
            <p className="collaboration-help">Files up to 10 MB can be shared with signed-in project users.</p>
            <div className="collaboration-files">{attachments.length ? attachments.map((attachment) => <div key={attachment.id}><span>{attachment.filename}<small>{attachment.uploader_name} · {attachment.size_bytes < 1024 ? `${attachment.size_bytes} B` : `${(attachment.size_bytes / 1024).toFixed(1)} KB`}</small></span><button type="button" aria-label={`Download ${attachment.filename}`} onClick={() => downloadFile(attachment)}><Download size={16} /></button><button type="button" className="collaboration-delete" aria-label={`Delete ${attachment.filename}`} onClick={() => removeFile(attachment)}><Trash2 size={14} /></button></div>) : <p>No files shared yet.</p>}</div>
          </section>
        </div>
      )}
    </div>
  );
}

export default Projects;
