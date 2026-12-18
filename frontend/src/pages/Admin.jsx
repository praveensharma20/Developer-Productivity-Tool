import { useCallback, useEffect, useState } from "react";
import { Users, UserRoundCog, FolderKanban, RefreshCw } from "lucide-react";
import { adminAPI, projectAPI } from "../services/api";
import "../styles/admin.css";

function Admin() {
  const [users, setUsers] = useState([]);
  const [teams, setTeams] = useState([]);
  const [projects, setProjects] = useState([]);
  const [teamName, setTeamName] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [userResponse, teamResponse, projectResponse] = await Promise.all([
        adminAPI.getUsers(),
        adminAPI.getTeams(),
        projectAPI.getAll(),
      ]);
      setUsers(userResponse.data.users || []);
      setTeams(teamResponse.data || []);
      setProjects(projectResponse.data || []);
    } catch (err) {
      setError(err.response?.data?.detail || "Could not load Admin data. Check the server and your Admin login.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const perform = async (action, successMessage) => {
    setSaving(true);
    setError("");
    setMessage("");
    try {
      await action();
      setMessage(successMessage);
      await refresh();
    } catch (err) {
      setError(err.response?.data?.detail || "The change could not be saved.");
    } finally {
      setSaving(false);
    }
  };

  const createTeam = (event) => {
    event.preventDefault();
    const value = teamName.trim();
    if (!value) return;
    perform(() => adminAPI.createTeam(value), "Team created.");
    setTeamName("");
  };

  const lastLogin = (value) => value ? new Date(value).toLocaleString() : "Never";

  const totals = {
    admin: users.filter((user) => user.role === "admin").length,
    team_leader: users.filter((user) => user.role === "team_leader").length,
    developer: users.filter((user) => user.role === "developer").length,
    loggedIn: users.filter((user) => user.login_count > 0).length,
  };

  return (
    <div className="admin-page">
      <header className="admin-heading">
        <div>
          <h2>Admin Dashboard</h2>
          <p>Manage accounts, teams, leaders, and project assignments.</p>
        </div>
        <button className="admin-refresh" onClick={refresh} disabled={loading}>
          <RefreshCw size={16} /> Refresh
        </button>
      </header>

      {error && <div className="admin-alert admin-error" role="alert">{error}</div>}
      {message && <div className="admin-alert admin-success" role="status">{message}</div>}

      <section className="admin-stats">
        {[
          ["People", users.length, Users],
          ["Admins", totals.admin, UserRoundCog],
          ["Team Leaders", totals.team_leader, Users],
          ["Developers", totals.developer, Users],
          ["Signed in at least once", totals.loggedIn, Users],
        ].map(([label, value, Icon]) => (
          <article className="admin-stat" key={label}>
            <Icon size={19} />
            <span>{label}</span>
            <strong>{loading ? "…" : value}</strong>
          </article>
        ))}
      </section>

      <section className="admin-panel">
        <div className="admin-section-heading">
          <div><h3>Teams</h3><p>Create teams, choose their leader, and add developers.</p></div>
        </div>
        <form className="admin-create-team" onSubmit={createTeam}>
          <input
            value={teamName}
            onChange={(event) => setTeamName(event.target.value)}
            placeholder="Team name"
            maxLength={100}
            aria-label="Team name"
          />
          <button type="submit" disabled={saving || !teamName.trim()}>Create team</button>
        </form>
        {loading ? <p className="admin-muted">Loading teams…</p> : teams.length === 0 ? (
          <p className="admin-muted">No teams yet. Create a team to get started.</p>
        ) : (
          <div className="admin-team-grid">
            {teams.map((team) => (
              <article className="admin-team-card" key={team.id}>
                <div className="admin-team-title">
                  <FolderKanban size={19} />
                  <div><strong>{team.name}</strong><span>{team.member_count} developers</span></div>
                </div>
                <label>
                  Team Leader
                  <select
                    value={team.leader_id ?? ""}
                    disabled={saving}
                    onChange={(event) => perform(
                      () => adminAPI.setTeamLeader(team.id, event.target.value ? Number(event.target.value) : null),
                      "Team Leader assignment saved."
                    )}
                  >
                    <option value="">Unassigned</option>
                    {users.filter((user) => user.role === "team_leader").map((user) => (
                      <option key={user.id} value={user.id}>{user.full_name}</option>
                    ))}
                  </select>
                </label>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="admin-panel">
        <div className="admin-section-heading">
          <div><h3>Project team assignments</h3><p>Choose the team responsible for each project.</p></div>
        </div>
        {loading ? <p className="admin-muted">Loading projects…</p> : projects.length === 0 ? (
          <p className="admin-muted">Create a project first, then assign it to a team here.</p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table"><thead><tr><th>Project</th><th>Status</th><th>Team</th></tr></thead>
              <tbody>{projects.map((project) => (
                <tr key={project.id}>
                  <td>{project.name}</td><td>{project.status.replaceAll("_", " ")}</td>
                  <td><select
                    value={project.team_id ?? ""}
                    disabled={saving}
                    onChange={(event) => perform(
                      () => adminAPI.setProjectTeam(project.id, event.target.value ? Number(event.target.value) : null),
                      "Project team assignment saved."
                    )}
                  >
                    <option value="">No team</option>
                    {teams.map((team) => <option key={team.id} value={team.id}>{team.name}</option>)}
                  </select></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </section>

      <section className="admin-panel">
        <div className="admin-section-heading">
          <div><h3>People and access</h3><p>Promote Developers to Team Leaders and assign Developers to teams.</p></div>
        </div>
        {loading ? <p className="admin-muted">Loading accounts…</p> : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Team</th><th>Logins</th><th>Last login</th></tr></thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id}>
                    <td>{user.full_name}</td>
                    <td>{user.email}</td>
                    <td>
                      {user.role === "admin" ? <span className="admin-role-label">Admin</span> : (
                        <select
                          value={user.role}
                          disabled={saving}
                          onChange={(event) => perform(
                            () => adminAPI.updateRole(user.id, event.target.value),
                            "User role updated."
                          )}
                        >
                          <option value="developer">Developer</option>
                          <option value="team_leader">Team Leader</option>
                        </select>
                      )}
                    </td>
                    <td>
                      {user.role === "developer" ? (
                        <select
                          value={user.team_id ?? ""}
                          disabled={saving}
                          onChange={(event) => perform(
                            () => adminAPI.setUserTeam(user.id, event.target.value ? Number(event.target.value) : null),
                            "Developer team assignment saved."
                          )}
                        >
                          <option value="">No team</option>
                          {teams.map((team) => <option key={team.id} value={team.id}>{team.name}</option>)}
                        </select>
                      ) : user.team_id ? teams.find((team) => team.id === user.team_id)?.name || "—" : "—"}
                    </td>
                    <td>{user.login_count}</td>
                    <td>{lastLogin(user.last_login_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default Admin;
