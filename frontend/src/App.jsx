
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";

import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import DashboardLayout from "./layouts/DashboardLayout";
import Projects from "./pages/Projects";
import Tasks from "./pages/Tasks";
import Snippets from "./pages/Snippets";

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

        {/* Dashboard layout and application routes */}
        <Route element={<DashboardLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />

          <Route path="/projects" element={<Projects />} />
          <Route path="/tasks" element={<Tasks />} />
          <Route path="/snippets" element={<Snippets  />} />
          <Route path="/editor" element={<ComingSoon />} />
          <Route path="/github" element={<ComingSoon />} />
          <Route path="/time-tracking" element={<ComingSoon />} />
          <Route path="/pomodoro" element={<ComingSoon />} />
          <Route path="/bugs" element={<ComingSoon />} />
          <Route path="/work-logs" element={<ComingSoon />} />
          <Route path="/analytics" element={<ComingSoon />} />
          <Route path="/team" element={<ComingSoon />} />
          <Route path="/settings" element={<ComingSoon />} />
          <Route path="/profile" element={<ComingSoon />} />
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
