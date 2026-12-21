import { useEffect, useState } from "react";
import { Moon, Save, Settings as SettingsIcon, Sun, Timer } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import "../styles/settings.css";

const DEFAULTS = { focusMinutes: 25, breakMinutes: 5 };

function readPreferences(key) {
  try {
    const saved = JSON.parse(localStorage.getItem(key) || "null");
    return {
      focusMinutes: Number.isInteger(saved?.focusMinutes) && saved.focusMinutes >= 1 && saved.focusMinutes <= 120 ? saved.focusMinutes : DEFAULTS.focusMinutes,
      breakMinutes: Number.isInteger(saved?.breakMinutes) && saved.breakMinutes >= 1 && saved.breakMinutes <= 60 ? saved.breakMinutes : DEFAULTS.breakMinutes,
    };
  } catch {
    return DEFAULTS;
  }
}

export default function Settings() {
  const { user } = useAuth();
  const key = `developer-productivity-settings-${user?.id ?? "local"}`;
  const [preferences, setPreferences] = useState(() => readPreferences(key));
  const [message, setMessage] = useState("");
  const [theme, setTheme] = useState(() => localStorage.getItem("developer-productivity-theme") === "light" ? "light" : "dark");
  const ThemeIcon = theme === "light" ? Sun : Moon;

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("developer-productivity-theme", theme);
  }, [theme]);

  const update = (field) => (event) => {
    setPreferences((current) => ({ ...current, [field]: Number(event.target.value) }));
    setMessage("");
  };

  const save = (event) => {
    event.preventDefault();
    try {
      localStorage.setItem(key, JSON.stringify(preferences));
      setMessage("Settings saved. The Pomodoro timer will use these durations next time you open it.");
    } catch {
      setMessage("Could not save settings in this browser.");
    }
  };

  return (
    <section className="settings-page">
      <header className="settings-heading">
        <div><h2>Settings</h2><p>Choose your personal timer and appearance preferences.</p></div>
      </header>
      <section className="settings-panel settings-appearance" aria-labelledby="appearance-heading">
        <div className="settings-section-heading"><ThemeIcon size={19} /><div><h3 id="appearance-heading">Appearance</h3><p>Choose the color theme for this browser.</p></div></div>
        <div className="theme-options" role="group" aria-label="Color theme">
          <button type="button" className={`theme-option ${theme === "light" ? "selected" : ""}`} aria-pressed={theme === "light"} onClick={() => setTheme("light")}><Sun size={18} />Light</button>
          <button type="button" className={`theme-option ${theme === "dark" ? "selected" : ""}`} aria-pressed={theme === "dark"} onClick={() => setTheme("dark")}><Moon size={18} />Dark</button>
        </div>
      </section>
      <form className="settings-panel" onSubmit={save}>
        <div className="settings-section-heading"><Timer size={19} /><div><h3>Pomodoro timer</h3><p>Set how long your focus and break sessions last.</p></div></div>
        <div className="settings-fields">
          <label>Focus duration (minutes)<input type="number" min="1" max="120" value={preferences.focusMinutes} onChange={update("focusMinutes")} required /></label>
          <label>Break duration (minutes)<input type="number" min="1" max="60" value={preferences.breakMinutes} onChange={update("breakMinutes")} required /></label>
        </div>
        <p className="settings-help"><SettingsIcon size={15} /> Defaults are 25 minutes of focus and a 5-minute break.</p>
        {message && <p className="settings-message" role="status">{message}</p>}
        <button className="settings-save" type="submit"><Save size={16} /> Save settings</button>
      </form>
    </section>
  );
}
