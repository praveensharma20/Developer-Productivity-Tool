
import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";
import "../styles/dashboard.css";

function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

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
    "/team": "Team",
    "/settings": "Settings",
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
