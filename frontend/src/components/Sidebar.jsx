
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  LayoutDashboard,
  FolderKanban,
  CheckSquare,
  Code2,
  Terminal,
  GitBranch,
  Clock,
  Timer,
  Bug,
  FileText,
  ChartNoAxesCombined,
  Settings,
  LogOut,
  X,
  Users,
  ShieldCheck,
  FileDown,
} from "lucide-react";

import "../styles/sidebar.css";

function Sidebar({ isOpen, onClose }) {
  const navigate = useNavigate();
  const { user, logout, profilePhotoUrl } = useAuth();
  const menuItems = [
    { title: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
    { title: "My Projects", path: "/projects", icon: FolderKanban },
    { title: "My Tasks", path: "/tasks", icon: CheckSquare },
    { title: "Code Snippets", path: "/snippets", icon: Code2 },
    { title: "Code Editor", path: "/editor", icon: Terminal },
    { title: "GitHub Activity", path: "/github", icon: GitBranch },
    { title: "Time Tracking", path: "/time-tracking", icon: Clock },
    { title: "Pomodoro Timer", path: "/pomodoro", icon: Timer },
    { title: "Bug Tracker", path: "/bugs", icon: Bug },
    { title: "Daily Work Logs", path: "/work-logs", icon: FileText },
    { title: "Analytics", path: "/analytics", icon: ChartNoAxesCombined },
    { title: "Reports", path: "/reports", icon: FileDown },
    user?.role === "admin"
      ? { title: "Admin", path: "/admin", icon: ShieldCheck }
      : { title: "Team", path: "/team", icon: Users },
    { title: "Settings", path: "/settings", icon: Settings },
  ];

  const handleLogout = async () => {
    try {
      await logout();
    } finally {
      onClose?.();
      navigate("/login", { replace: true });
    }
  };

  return (
    <>
      {isOpen && (
        <div className="sidebar-overlay" onClick={onClose}></div>
      )}

      <aside className={`sidebar ${isOpen ? "sidebar-open" : ""}`}>
        <div className="sidebar-header">
          <div className="sidebar-brand">
            <div className="sidebar-logo">
              <img src="/app-logo.jpeg" alt="Developer Productivity Tool" />
            </div>

            <div>
              <h2>DevProductivity</h2>
              <span>Developer Workspace</span>
            </div>
          </div>

          <button
            className="sidebar-close"
            onClick={onClose}
            aria-label="Close sidebar"
          >
            <X size={21} />
          </button>
        </div>

        <div className="sidebar-section-title">WORKSPACE</div>

        <nav className="sidebar-nav">
          {menuItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === "/dashboard"}
                onClick={onClose}
                className={({ isActive }) =>
                  `sidebar-link ${isActive ? "active" : ""}`
                }
              >
                <Icon size={19} />
                <span>{item.title}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-user">
            <div className="sidebar-avatar">
              {profilePhotoUrl ? <img src={profilePhotoUrl} alt="" /> : user?.full_name?.charAt(0)?.toUpperCase() || "D"}
            </div>

            <div className="sidebar-user-info">
              <strong>{user?.full_name || "Developer"}</strong>
              <span>{user?.role?.replaceAll("_", " ") || "developer"}</span>
            </div>
          </div>

          <button
            className="sidebar-logout"
            onClick={handleLogout}
            type="button"
          >
            <LogOut size={19} />
            <span>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
