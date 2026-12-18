import { useCallback, useEffect, useState } from "react";
import { FolderKanban, Users, RefreshCw } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { teamAPI } from "../services/api";
import "../styles/admin.css";

function Team() {
  const { user } = useAuth();
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await teamAPI.getOverview();
      setOverview(response.data);
    } catch (err) {
      setError(err.response?.data?.detail || "Could not load your team.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const assign = async (operation) => {
    setError("");
    setMessage("");
    try {
      await operation();
      setMessage("Assignment saved.");
      await refresh();
    } catch (err) {
      setError(err.response?.data?.detail || "Assignment could not be saved.");
    }
  };

  if (user?.role !== "team_leader") {
    return (
      <section className="admin-panel">
        <h2>Team</h2>
        <p className="admin-muted">The Team view is available to Team Leaders. Your current role is {user?.role?.replaceAll("_", " ")}.</p>
      </section>
    );
  }

  return (
    <div className="admin-page">
      <header className="admin-heading">
        <div><h2>{overview?.team_name || "My Team"}</h2><p>Review team members, projects, and tasks.</p></div>
        <button className="admin-refresh" onClick={refresh} disabled={loading}><RefreshCw size={16} /> Refresh</button>
      </header>
      {error && <div className="admin-alert admin-error" role="alert">{error}</div>}
      {message && <div className="admin-alert admin-success" role="status">{message}</div>}

      {loading ? <section className="admin-panel"><p className="admin-muted">Loading team…</p></section> : overview && (
        <>
          <section className="admin-panel">
            <div className="admin-section-heading"><div><h3><Users size={18} /> Developers</h3><p>Only developers assigned to your team can be selected.</p></div></div>
            {overview.members.length ? (
              <div className="admin-table-wrap">
                <table className="admin-table"><thead><tr><th>Name</th><th>Email</th><th>Logins</th><th>Last login</th></tr></thead>
                  <tbody>{overview.members.map((member) => <tr key={member.id}>
                    <td>{member.full_name}</td><td>{member.email}</td><td>{member.login_count}</td>
                    <td>{member.last_login_at ? new Date(member.last_login_at).toLocaleString() : "Never"}</td>
                  </tr>)}</tbody>
                </table>
              </div>
            ) : <p className="admin-muted">No Developers have been assigned to this team yet.</p>}
          </section>

          <section className="admin-panel">
            <div className="admin-section-heading"><div><h3><FolderKanban size={18} /> Team projects</h3><p>Assign a project owner from your team’s Developers.</p></div></div>
            {overview.projects.length ? (
              <div className="admin-team-grid">{overview.projects.map((project) => (
                <article className="admin-team-card" key={project.id}>
                  <div className="admin-team-title"><FolderKanban size={19} /><div><strong>{project.name}</strong><span>{project.status.replaceAll("_", " ")}</span></div></div>
                  <label>Project owner
                    <select value={project.owner_id ?? ""} onChange={(event) => assign(
                      () => teamAPI.assignProjectOwner(project.id, event.target.value ? Number(event.target.value) : null)
                    )}>
                      <option value="">Unassigned</option>
                      {overview.members.map((member) => <option key={member.id} value={member.id}>{member.full_name}</option>)}
                    </select>
                  </label>
                </article>
              ))}</div>
            ) : <p className="admin-muted">No projects have been assigned to your team by an Admin yet.</p>}
          </section>

          <section className="admin-panel">
            <div className="admin-section-heading"><div><h3>Task assignments</h3><p>Assign tasks only to Developers on your team.</p></div></div>
            {overview.tasks.length ? <div className="admin-table-wrap">
              <table className="admin-table"><thead><tr><th>Task</th><th>Status</th><th>Priority</th><th>Assignee</th></tr></thead>
                <tbody>{overview.tasks.map((task) => <tr key={task.id}>
                  <td>{task.title}</td><td>{task.status.replaceAll("_", " ")}</td><td>{task.priority}</td>
                  <td><select value={task.assignee_id ?? ""} onChange={(event) => assign(
                    () => teamAPI.assignTask(task.id, event.target.value ? Number(event.target.value) : null)
                  )}>
                    <option value="">Unassigned</option>
                    {overview.members.map((member) => <option key={member.id} value={member.id}>{member.full_name}</option>)}
                  </select></td>
                </tr>)}</tbody>
              </table>
            </div> : <p className="admin-muted">No tasks are attached to your team projects yet.</p>}
          </section>
        </>
      )}
    </div>
  );
}

export default Team;
