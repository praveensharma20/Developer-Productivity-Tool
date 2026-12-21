
import { useEffect, useMemo, useState } from "react";
import {
  Menu,
  Search,
  Bell,
  ChevronDown,
  User,
  Settings,
  LogOut,
  CalendarDays,
  MessageCircle,
  CheckCheck,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { bugAPI, projectAPI, snippetAPI, taskAPI } from "../services/api";
import "../styles/navbar.css";

function Navbar({ onMenuClick, title = "Dashboard" }) {
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [tasks, setTasks] = useState([]);
  const [projectUpdates, setProjectUpdates] = useState([]);
  const [readNotificationIds, setReadNotificationIds] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);

  const { user, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    const load = async () => {
      const [taskResult, projectResult] = await Promise.allSettled([taskAPI.getAll(), projectAPI.getAll()]);
      if (!active) return;
      const nextTasks = taskResult.status === "fulfilled" && Array.isArray(taskResult.value.data) ? taskResult.value.data : [];
      const projects = projectResult.status === "fulfilled" && Array.isArray(projectResult.value.data) ? projectResult.value.data : [];
      setTasks(nextTasks);
      const updates = await Promise.allSettled(projects.map((project) => projectAPI.comments(project.id)));
      if (!active) return;
      setProjectUpdates(updates.flatMap((result, index) => result.status === "fulfilled"
        ? result.value.data.filter((comment) => comment.author_id !== user?.id).map((comment) => ({ ...comment, project_name: projects[index].name }))
        : []));
    };
    load();
    const interval = window.setInterval(load, 60000);
    return () => { active = false; window.clearInterval(interval); };
  }, [user?.id]);

  useEffect(() => {
    try {
      const all = JSON.parse(localStorage.getItem("dpt-read-notifications") || "{}");
      setReadNotificationIds(Array.isArray(all) ? [] : (all[user?.id] || []));
    } catch { setReadNotificationIds([]); }
  }, [user?.id]);

  useEffect(() => {
    const query = searchQuery.trim().toLowerCase();
    if (query.length < 2) {
      setSearchResults([]);
      setSearchLoading(false);
      return undefined;
    }

    let active = true;
    setSearchLoading(true);
    const timer = setTimeout(async () => {
      const responses = await Promise.allSettled([
        projectAPI.getAll(),
        taskAPI.getAll(),
        snippetAPI.getAll(),
        bugAPI.getAll(),
      ]);

      if (!active) return;
      const groups = [
        { type: "Project", path: "/projects", response: responses[0], fields: ["name", "description"] },
        { type: "Task", path: "/tasks", response: responses[1], fields: ["title", "description"] },
        { type: "Snippet", path: "/snippets", response: responses[2], fields: ["title", "description", "code"] },
        { type: "Bug report", path: "/bugs", response: responses[3], fields: ["title", "description"] },
      ];
      const results = groups.flatMap((group) => {
        if (group.response.status !== "fulfilled" || !Array.isArray(group.response.value.data)) return [];
        return group.response.value.data
          .filter((item) => group.fields.some((field) => String(item[field] || "").toLowerCase().includes(query)))
          .slice(0, 4)
          .map((item) => ({
            id: `${group.type}-${item.id}`,
            type: group.type,
            title: item.title || item.name || "Untitled",
            path: group.path,
          }));
      });
      setSearchResults(results);
      setSearchLoading(false);
    }, 250);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [searchQuery]);

  const notifications = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const cutoff = new Date(today);
    cutoff.setDate(cutoff.getDate() + 7);

    const assignedTasks = tasks.filter((task) => task.status !== "completed" && task.assignee_id === user?.id);
    const assignmentItems = assignedTasks.map((task) => ({ id: `task-assigned-${task.id}`, title: task.title, detail: `Assigned task - ${task.priority} priority`, path: "/tasks", date: task.created_at ? new Date(task.created_at) : null, icon: "task" }));
    const deadlineItems = tasks.filter((task) => task.status !== "completed" && task.due_date).flatMap((task) => {
      const dueDate = new Date(`${String(task.due_date).slice(0, 10)}T00:00:00`);
      if (Number.isNaN(dueDate.getTime()) || dueDate > cutoff) return [];
      return [{ id: `task-due-${task.id}`, title: task.title, detail: `${dueDate < today ? "Overdue" : "Due"} - ${dueDate.toLocaleDateString()}`, path: "/tasks", date: dueDate, icon: "deadline" }];
    });
    const updateItems = projectUpdates.map((comment) => ({ id: `project-comment-${comment.id}`, title: comment.project_name, detail: `${comment.author_name}: ${comment.body}`, path: "/projects", date: new Date(comment.created_at), icon: "update" }));
    return [...assignmentItems, ...deadlineItems, ...updateItems].sort((a, b) => (b.date?.getTime() || 0) - (a.date?.getTime() || 0));
  }, [tasks, projectUpdates, user?.id]);

  const unreadCount = notifications.filter((item) => !readNotificationIds.includes(item.id)).length;
  const markNotificationRead = (id) => {
    const next = [...new Set([...readNotificationIds, id])];
    setReadNotificationIds(next);
    try {
      const all = JSON.parse(localStorage.getItem("dpt-read-notifications") || "{}");
      const byUser = Array.isArray(all) ? {} : all;
      byUser[user?.id] = next;
      localStorage.setItem("dpt-read-notifications", JSON.stringify(byUser));
    } catch { /* Keep the notification list usable if browser storage is unavailable. */ }
  };
  const markAllRead = () => {
    const next = [...new Set([...readNotificationIds, ...notifications.map((item) => item.id)])];
    setReadNotificationIds(next);
    try {
      const all = JSON.parse(localStorage.getItem("dpt-read-notifications") || "{}");
      const byUser = Array.isArray(all) ? {} : all;
      byUser[user?.id] = next;
      localStorage.setItem("dpt-read-notifications", JSON.stringify(byUser));
    } catch { /* Keep the notification list usable if browser storage is unavailable. */ }
  };

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      setProfileOpen(false);
      navigate("/login", { replace: true });
    }
  };

  const displayName = user?.full_name || "Developer";
  const initial = displayName.charAt(0).toUpperCase();

  return (
    <header className="navbar">
      <div className="navbar-left">
        <button
          className="menu-button"
          onClick={onMenuClick}
          aria-label="Open navigation"
        >
          <Menu size={23} />
        </button>

        <div className="navbar-title">
          <h2>{title}</h2>
          <span>Welcome to your workspace</span>
        </div>
      </div>

      <div className="navbar-right">
        <div className="navbar-search">
          <Search size={18} />
          <input
            type="search"
            placeholder="Search anything..."
            aria-label="Search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            onFocus={() => setNotificationsOpen(false)}
          />
          <span className="search-shortcut">Ctrl K</span>
          {searchQuery.trim().length >= 2 && (
            <div className="navbar-search-results" role="region" aria-label="Search results">
              {searchLoading ? (
                <p className="navbar-search-message">Searching...</p>
              ) : searchResults.length ? (
                searchResults.map((result) => (
                  <Link
                    key={result.id}
                    to={result.path}
                    className="navbar-search-result"
                    onClick={() => setSearchQuery("")}
                  >
                    <span>{result.title}</span>
                    <small>{result.type}</small>
                  </Link>
                ))
              ) : (
                <p className="navbar-search-message">No matching items found.</p>
              )}
            </div>
          )}
        </div>

        <button
          className="notification-button"
          type="button"
          aria-label="Notifications"
          aria-expanded={notificationsOpen}
          title="Notifications"
          onClick={() => {
            setNotificationsOpen((open) => !open);
            setProfileOpen(false);
          }}
        >
          <Bell size={20} />
          {unreadCount > 0 && <span className="notification-dot"></span>}
        </button>

        {notificationsOpen && (
          <div className="notification-dropdown" role="region" aria-label="Notifications">
            <div className="notification-dropdown-header">
              <strong>Notifications</strong>
              <span>{unreadCount} unread</span>
            </div>
            {notifications.length ? (
              <div className="notification-list">
                {unreadCount > 0 && <button type="button" className="notification-mark-all" onClick={markAllRead}><CheckCheck size={15} /> Mark all as read</button>}
                {notifications.map((item) => {
                  const Icon = item.icon === "update" ? MessageCircle : CalendarDays;
                  return (
                    <Link
                      className="notification-item"
                      key={item.id}
                      to={item.path}
                      onClick={() => { markNotificationRead(item.id); setNotificationsOpen(false); }}
                    >
                      <Icon size={17} />
                      <span>
                        <strong>{item.title}</strong>
                        <small>{item.detail}</small>
                      </span>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <p className="notification-empty">No new assignments, deadlines, or project updates.</p>
            )}
          </div>
        )}

        <div className="navbar-profile-wrapper">
          <button
            className="navbar-profile"
            onClick={() => setProfileOpen(!profileOpen)}
            aria-expanded={profileOpen}
          >
            <div className="profile-avatar">{initial}</div>

            <div className="profile-info">
              <strong>{displayName}</strong>
              <span>{user?.role || "Developer"}</span>
            </div>

            <ChevronDown size={16} />
          </button>

          {profileOpen && (
            <div className="profile-dropdown">
              <Link
                to="/profile"
                onClick={() => setProfileOpen(false)}
              >
                <User size={17} />
                My Profile
              </Link>

              <Link
                to="/settings"
                onClick={() => setProfileOpen(false)}
              >
                <Settings size={17} />
                Settings
              </Link>

              <div className="dropdown-divider"></div>

              <button
                type="button"
                onClick={handleLogout}
                className="logout-button"
              >
                <LogOut size={17} />
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export default Navbar;
