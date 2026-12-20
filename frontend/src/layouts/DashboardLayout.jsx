
import { useState } from "react";
import {
  Outlet,
  useLocation,
  Navigate,
} from "react-router-dom";

import { useAuth } from "../context/AuthContext";
import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";
import "../styles/dashboard.css";

function DashboardLayout() {
  const { user, loading } = useAuth();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  // Wait until the existing login session is checked
  if (loading) {
    return <div className="dashboard-panel">Loading...</div>;
  }

  // Redirect users who are not logged in
  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location }}
      />
    );
  }

  const pageTitles = {
    "/dashboard": "Dashboard",
    "/projects": "My Projects",
    "/tasks": "My Tasks",
    "/snippets": "Code Snippets",
    "/editor": "Code Editor",
    "/github": "GitHub Activity",
    "/time-tracking": "Time Tracking",
    "/pomodoro": "Pomodoro Timer",
    "/bugs": "Bug Tracker",
    "/work-logs": "Daily Work Logs",
    "/analytics": "Analytics",
    "/reports": "Reports",
    "/team": "Team",
    "/admin": "Admin Dashboard",
    "/settings": "Settings",
    "/profile": "Profile",
  };

  const title = pageTitles[location.pathname] || "Dashboard";

  return (
    <div className="dashboard-layout">
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="dashboard-main">
        <Navbar
          title={title}
          onMenuClick={() => setSidebarOpen(true)}
        />

        <main className="dashboard-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default DashboardLayout;
