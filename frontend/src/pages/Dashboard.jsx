
import {
  FolderKanban,
  CheckCircle2,
  Clock3,
  ListTodo,
  ArrowUpRight,
  ArrowRight,
  MoreHorizontal,
  CircleDot,
} from "lucide-react";
import "../styles/dashboard.css";

function Dashboard() {
  const stats = [
    {
      title: "Total Projects",
      value: "08",
      change: "+2 this month",
      icon: FolderKanban,
      color: "purple",
    },
    {
      title: "Completed Tasks",
      value: "24",
      change: "+5 this week",
      icon: CheckCircle2,
      color: "green",
    },
    {
      title: "Pending Tasks",
      value: "12",
      change: "4 high priority",
      icon: ListTodo,
      color: "orange",
    },
    {
      title: "Hours Worked",
      value: "36.5h",
      change: "This week",
      icon: Clock3,
      color: "blue",
    },
  ];

  const projects = [
    {
      name: "Developer Productivity Tool",
      category: "Web Application",
      progress: 75,
      status: "In Progress",
      color: "purple",
    },
    {
      name: "AI Study Assistant",
      category: "Full Stack Project",
      progress: 60,
      status: "In Progress",
      color: "blue",
    },
    {
      name: "Code Snippet Manager",
      category: "Development Tool",
      progress: 100,
      status: "Completed",
      color: "green",
    },
  ];

  const tasks = [
    {
      name: "Build authentication UI",
      project: "Developer Productivity Tool",
      priority: "High",
      status: "In Progress",
    },
    {
      name: "Create dashboard layout",
      project: "Developer Productivity Tool",
      priority: "Medium",
      status: "Pending",
    },
    {
      name: "Design project cards",
      project: "Developer Productivity Tool",
      priority: "Low",
      status: "Completed",
    },
    {
      name: "Create reusable components",
      project: "AI Study Assistant",
      priority: "High",
      status: "In Progress",
    },
  ];

  const activities = [
    {
      title: "Completed authentication UI",
      time: "Today, 10:30 AM",
      color: "green",
    },
    {
      title: "Created a new project",
      time: "Today, 09:15 AM",
      color: "purple",
    },
    {
      title: "Updated task progress",
      time: "Yesterday, 04:20 PM",
      color: "blue",
    },
  ];

  return (
    <div className="dashboard-page">
      <div className="dashboard-welcome">
        <div>
          <h1>Welcome back, Developer! 👋</h1>
          <p>Here's what's happening with your development work today.</p>
        </div>

        <button className="dashboard-date">
          <Clock3 size={17} />
          My Workspace
        </button>
      </div>

      {/* Statistics */}
      <section className="stats-grid">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div className="stat-card" key={stat.title}>
              <div className="stat-top">
                <div className={`stat-icon ${stat.color}`}>
                  <Icon size={22} />
                </div>
                <MoreHorizontal size={20} className="stat-more" />
              </div>

              <h3>{stat.title}</h3>
              <div className="stat-bottom">
                <strong>{stat.value}</strong>
                <span>{stat.change}</span>
              </div>
            </div>
          );
        })}
      </section>

      {/* Projects and Tasks */}
      <section className="dashboard-middle">
        <div className="dashboard-panel projects-panel">
          <div className="panel-header">
            <div>
              <h2>My Projects</h2>
              <p>Track your ongoing projects</p>
            </div>
            <a href="/projects">
              View all <ArrowRight size={15} />
            </a>
          </div>

          <div className="project-list">
            {projects.map((project) => (
              <div className="project-item" key={project.name}>
                <div className="project-info">
                  <div className={`project-symbol ${project.color}`}>
                    <FolderKanban size={19} />
                  </div>

                  <div className="project-name">
                    <h3>{project.name}</h3>
                    <span>{project.category}</span>
                  </div>

                  <span className={`project-status ${project.color}`}>
                    {project.status}
                  </span>
                </div>

                <div className="project-progress-info">
                  <span>Progress</span>
                  <strong>{project.progress}%</strong>
                </div>

                <div className="progress-track">
                  <div
                    className={`progress-fill ${project.color}`}
                    style={{ width: `${project.progress}%` }}
                  ></div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="dashboard-panel tasks-panel">
          <div className="panel-header">
            <div>
              <h2>My Tasks</h2>
              <p>Your latest assigned tasks</p>
            </div>
            <a href="/tasks">
              View all <ArrowRight size={15} />
            </a>
          </div>

          <div className="task-list">
            {tasks.map((task) => (
              <div className="task-item" key={task.name}>
                <div className="task-details">
                  <CircleDot size={17} />
                  <div>
                    <h3>{task.name}</h3>
                    <span>{task.project}</span>
                  </div>
                </div>

                <div className="task-labels">
                  <span className={`priority ${task.priority.toLowerCase()}`}>
                    {task.priority}
                  </span>
                  <span className={`task-status ${task.status.toLowerCase().replace(" ", "-")}`}>
                    {task.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom Section */}
      <section className="dashboard-bottom">
        <div className="dashboard-panel activity-panel">
          <div className="panel-header">
            <div>
              <h2>Recent Activity</h2>
              <p>Your latest development activities</p>
            </div>
            <MoreHorizontal size={21} />
          </div>

          <div className="activity-list">
            {activities.map((activity) => (
              <div className="activity-item" key={activity.title}>
                <div className={`activity-dot ${activity.color}`}></div>
                <div>
                  <h3>{activity.title}</h3>
                  <span>{activity.time}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="dashboard-panel productivity-panel">
          <div className="panel-header">
            <div>
              <h2>Weekly Productivity</h2>
              <p>Your development overview</p>
            </div>
            <ArrowUpRight size={20} />
          </div>

          <div className="productivity-value">
            <strong>85%</strong>
            <span>Weekly target progress</span>
          </div>

          <div className="weekly-progress">
            <div style={{ width: "85%" }}></div>
          </div>

          <p className="productivity-message">
            Great progress! Keep up your coding consistency.
          </p>
        </div>
      </section>
    </div>
  );
}

export default Dashboard;
