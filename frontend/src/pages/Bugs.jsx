import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertTriangle, Bug as BugIcon, Plus, Search, Trash2, X } from "lucide-react";
import { bugAPI, projectAPI } from "../services/api";
import "../styles/bugs.css";

const blankForm = {
  title: "",
  description: "",
  severity: "medium",
  project_id: "",
  assignee_id: "",
};

const statusLabels = {
  open: "Open",
  in_progress: "In Progress",
  resolved: "Resolved",
  closed: "Closed",
};

function Bugs() {
  const [bugs, setBugs] = useState([]);
  const [projects, setProjects] = useState([]);
  const [assignees, setAssignees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [severityFilter, setSeverityFilter] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(blankForm);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [bugsResponse, projectsResponse, assigneesResponse] = await Promise.all([
        bugAPI.getAll(),
        projectAPI.getAll(),
        bugAPI.getAssignees(),
      ]);
      setBugs(bugsResponse.data);
      setProjects(projectsResponse.data);
      setAssignees(assigneesResponse.data);
    } catch (err) {
      setError(err.response?.data?.detail || "Could not load bug reports. Check that you are signed in and the backend is running.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const resetForm = () => {
    setForm(blankForm);
    setEditingId(null);
    setShowForm(false);
  };

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    const payload = {
      ...form,
      title: form.title.trim(),
      description: form.description.trim(),
      project_id: form.project_id ? Number(form.project_id) : null,
      assignee_id: form.assignee_id ? Number(form.assignee_id) : null,
    };
    try {
      if (editingId) await bugAPI.update(editingId, payload);
      else await bugAPI.create(payload);
      resetForm();
      setMessage(editingId ? "Bug report updated." : "Bug reported.");
      await refresh();
    } catch (err) {
      setError(err.response?.data?.detail || "Could not save this bug report.");
    } finally {
      setSaving(false);
    }
  };

  const beginEdit = (bug) => {
    setForm({
      title: bug.title,
      description: bug.description,
      severity: bug.severity,
      project_id: bug.project_id ? String(bug.project_id) : "",
      assignee_id: bug.assignee_id ? String(bug.assignee_id) : "",
    });
    setEditingId(bug.id);
    setShowForm(true);
    setError("");
  };

  const changeStatus = async (bug, status) => {
    setError("");
    setMessage("");
    try {
      await bugAPI.update(bug.id, { status });
      setMessage("Bug status updated.");
      await refresh();
    } catch (err) {
      setError(err.response?.data?.detail || "Could not update status. You may not have permission to manage this report.");
    }
  };

  const removeBug = async (bug) => {
    if (!window.confirm(`Delete bug report “${bug.title}”?`)) return;
    setError("");
    setMessage("");
    try {
      await bugAPI.delete(bug.id);
      setMessage("Bug report deleted.");
      await refresh();
    } catch (err) {
      setError(err.response?.data?.detail || "Could not delete this report.");
    }
  };

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return bugs.filter((bug) => {
      const project = projects.find((item) => item.id === bug.project_id)?.name || "";
      const matchesText = `${bug.title} ${bug.description} ${project}`.toLowerCase().includes(term);
      return matchesText && (statusFilter === "all" || bug.status === statusFilter) &&
        (severityFilter === "all" || bug.severity === severityFilter);
    });
  }, [bugs, projects, search, statusFilter, severityFilter]);

  const openCount = bugs.filter((bug) => bug.status === "open").length;
  const criticalCount = bugs.filter((bug) => bug.severity === "critical" && !["resolved", "closed"].includes(bug.status)).length;
  const resolvedCount = bugs.filter((bug) => bug.status === "resolved" || bug.status === "closed").length;

  return (
    <div className="bugs-page">
      <header className="bugs-heading">
        <div><h2>Bug Tracker</h2><p>Report issues, set severity, assign developers, and track fixes.</p></div>
        <button className="bug-primary-button" onClick={() => { resetForm(); setShowForm(true); }}><Plus size={18} /> Report bug</button>
      </header>

      {error && <div className="bug-alert bug-error" role="alert">{error}</div>}
      {message && <div className="bug-alert bug-success" role="status">{message}</div>}

      <section className="bug-stats" aria-label="Issue summary">
        <article><span>Total reports</span><strong>{bugs.length}</strong></article>
        <article><span>Open</span><strong>{openCount}</strong></article>
        <article><span>Critical unresolved</span><strong>{criticalCount}</strong></article>
        <article><span>Resolved or closed</span><strong>{resolvedCount}</strong></article>
      </section>

      <div className="bugs-toolbar">
        <label className="bug-search"><Search size={18} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search reports or projects..." /></label>
        <select aria-label="Filter by status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="all">All statuses</option><option value="open">Open</option><option value="in_progress">In Progress</option><option value="resolved">Resolved</option><option value="closed">Closed</option>
        </select>
        <select aria-label="Filter by severity" value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value)}>
          <option value="all">All severity levels</option><option value="critical">Critical</option><option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option>
        </select>
      </div>

      <section className="bug-list">
        {loading ? <p className="bug-empty">Loading bug reports...</p> : filtered.length ? filtered.map((bug) => (
          <article className="bug-card" key={bug.id}>
            <div className="bug-card-top">
              <div className="bug-title-group"><span className={`bug-icon severity-${bug.severity}`}><BugIcon size={19} /></span><div><h3>{bug.title}</h3><p>{bug.description}</p></div></div>
              <span className={`bug-severity severity-${bug.severity}`}><AlertTriangle size={14} />{bug.severity}</span>
            </div>
            <div className="bug-meta">
              <span>{projects.find((item) => item.id === bug.project_id)?.name || "No project"}</span>
              <span>Reported {new Date(bug.created_at).toLocaleDateString()}</span>
              <span>Assignee: {assignees.find((person) => person.id === bug.assignee_id)?.full_name || "Unassigned"}</span>
              <label>Status <select value={bug.status} onChange={(e) => changeStatus(bug, e.target.value)} aria-label={`Status for ${bug.title}`}>
                {Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select></label>
              <div className="bug-actions"><button onClick={() => beginEdit(bug)} type="button">Edit</button><button className="bug-delete" onClick={() => removeBug(bug)} type="button" aria-label={`Delete ${bug.title}`}><Trash2 size={16} /></button></div>
            </div>
          </article>
        )) : <div className="bug-empty"><BugIcon size={34} /><h3>{bugs.length ? "No matching reports" : "No bugs reported"}</h3><p>{bugs.length ? "Adjust the search or filters." : "Use Report bug to record the first issue."}</p></div>}
      </section>

      {showForm && <div className="bug-modal-backdrop"><form className="bug-form" onSubmit={submit}>
        <div className="bug-form-heading"><h3>{editingId ? "Edit bug report" : "Report a bug"}</h3><button type="button" onClick={resetForm} aria-label="Close"><X size={20} /></button></div>
        <label>Title<input maxLength={160} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Short summary of the issue" required /></label>
        <label>Description<textarea maxLength={10000} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="What happened, and how can it be reproduced?" required /></label>
        <div className="bug-form-row"><label>Severity<select value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value })}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="critical">Critical</option></select></label>
          <label>Project (optional)<select value={form.project_id} onChange={(e) => setForm({ ...form, project_id: e.target.value })}><option value="">No project</option>{projects.map((project) => <option value={project.id} key={project.id}>{project.name}</option>)}</select></label></div>
        <label>Assign to developer (optional)<select value={form.assignee_id} onChange={(e) => setForm({ ...form, assignee_id: e.target.value })}><option value="">Unassigned</option>{assignees.map((person) => <option key={person.id} value={person.id}>{person.full_name}</option>)}</select></label>
        {error && <div className="bug-alert bug-error" role="alert">{error}</div>}
        <div className="bug-form-actions"><button type="button" onClick={resetForm} disabled={saving}>Cancel</button><button className="bug-primary-button" type="submit" disabled={saving}>{saving ? "Saving..." : editingId ? "Save changes" : "Create report"}</button></div>
      </form></div>}
    </div>
  );
}

export default Bugs;
