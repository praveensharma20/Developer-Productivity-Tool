
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";

import Login from "./pages/Login";
import Register from "./pages/Register";
import PasswordRecovery from "./pages/PasswordRecovery";
import Dashboard from "./pages/Dashboard";
import DashboardLayout from "./layouts/DashboardLayout";
import Projects from "./pages/Projects";
import Tasks from "./pages/Tasks";
import Snippets from "./pages/Snippets";
import WorkLogs from "./pages/WorkLogs";
import Admin from "./pages/Admin";
import Team from "./pages/Team";
import CodeEditor from "./pages/CodeEditor";
import Pomodoro from "./pages/Pomodoro";
import Bugs from "./pages/Bugs";
import Analytics from "./pages/Analytics";
import Reports from "./pages/Reports";
import GitHubActivity from "./pages/GitHubActivity";
import Settings from "./pages/Settings";
import Profile from "./pages/Profile";
import { useAuth } from "./context/AuthContext";

// Temporary page for modules under development
function ComingSoon() {
  const location = useLocation();

  const pageName = location.pathname
    .split("/")
    .filter(Boolean)[0]
    ?.replaceAll("-", " ");

  return (
    <div className="dashboard-panel">
      <h2 style={{ textTransform: "capitalize" }}>
        {pageName || "Page"}
      </h2>

      <p style={{ color: "#94a3b8" }}>
        This module is under development. We'll build it next.
      </p>
    </div>
  );
}

function AdminOnly() {
  const { user } = useAuth();
  return user?.role === "admin" ? <Admin /> : <Navigate to="/dashboard" replace />;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Authentication routes */}
        <Route
          path="/"
          element={<Navigate to="/login" replace />}
        />

        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<PasswordRecovery />} />
        <Route path="/password-reset" element={<PasswordRecovery />} />
        {/* Keep the URL used by existing password-reset emails working. */}
        <Route path="/reset-password" element={<PasswordRecovery />} />

        {/* Dashboard layout and application routes */}
        <Route element={<DashboardLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/admin" element={<AdminOnly />} />

          <Route path="/projects" element={<Projects />} />
          <Route path="/tasks" element={<Tasks />} />
          <Route path="/snippets" element={<Snippets  />} />
          <Route path="/editor" element={<CodeEditor />} />
          <Route path="/github" element={<GitHubActivity />} />
          <Route path="/time-tracking" element={<WorkLogs />} />
          <Route path="/pomodoro" element={<Pomodoro />} />
          <Route path="/bugs" element={<Bugs />} />
          <Route path="/work-logs" element={<WorkLogs />} />
          <Route path="/analytics" element={<Analytics />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/team" element={<Team />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/profile" element={<Profile />} />
        </Route>

        {/* Unknown routes */}
        <Route
          path="*"
          element={<Navigate to="/login" replace />}
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
