
import { useState } from "react";
import {
  Menu,
  Search,
  Bell,
  ChevronDown,
  User,
  Settings,
  LogOut,
} from "lucide-react";
import { Link } from "react-router-dom";
import "../styles/navbar.css";

function Navbar({ onMenuClick, title = "Dashboard" }) {
  const [profileOpen, setProfileOpen] = useState(false);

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
          />
          <span className="search-shortcut">Ctrl K</span>
        </div>

        <button
          className="notification-button"
          aria-label="Notifications"
          title="Notifications"
        >
          <Bell size={20} />
          <span className="notification-dot"></span>
        </button>

        <div className="navbar-profile-wrapper">
          <button
            className="navbar-profile"
            onClick={() => setProfileOpen(!profileOpen)}
            aria-expanded={profileOpen}
          >
            <div className="profile-avatar">D</div>
            <div className="profile-info">
              <strong>Developer</strong>
              <span>Developer</span>
            </div>
            <ChevronDown size={16} />
          </button>

          {profileOpen && (
            <div className="profile-dropdown">
              <Link to="/profile" onClick={() => setProfileOpen(false)}>
                <User size={17} />
                My Profile
              </Link>

              <Link to="/settings" onClick={() => setProfileOpen(false)}>
                <Settings size={17} />
                Settings
              </Link>

              <div className="dropdown-divider"></div>

              <Link to="/login" onClick={() => setProfileOpen(false)}>
                <LogOut size={17} />
                Logout
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export default Navbar;
