import { useEffect, useState } from "react";
import { KeyRound, Moon, Save, Settings as SettingsIcon, ShieldCheck, Sun, Timer } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { authAPI } from "../services/api";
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
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(Boolean(user?.two_factor_enabled));
  const [setupSecret, setSetupSecret] = useState("");
  const [twoFactorCode, setTwoFactorCode] = useState("");
  const [twoFactorBusy, setTwoFactorBusy] = useState(false);
  const [twoFactorMessage, setTwoFactorMessage] = useState("");
  const [theme, setTheme] = useState(() => localStorage.getItem("developer-productivity-theme") === "light" ? "light" : "dark");
  const ThemeIcon = theme === "light" ? Sun : Moon;

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("developer-productivity-theme", theme);
  }, [theme]);

  useEffect(() => {
    let active = true;
    authAPI.getTwoFactorStatus()
      .then(({ data }) => { if (active) setTwoFactorEnabled(data.enabled); })
      .catch(() => { if (active) setTwoFactorMessage("Could not load two-step authentication status."); });
    return () => { active = false; };
  }, []);

  const beginTwoFactorSetup = async () => {
    setTwoFactorBusy(true);
    setTwoFactorMessage("");
    try {
      const { data } = await authAPI.setupTwoFactor();
      setSetupSecret(data.secret);
      setTwoFactorCode("");
      setTwoFactorMessage("Add this account manually in your authenticator app, then enter its current 6-digit code below.");
    } catch (error) {
      setTwoFactorMessage(error.response?.data?.detail || "Could not start two-step setup.");
    } finally {
      setTwoFactorBusy(false);
    }
  };

  const confirmTwoFactor = async (event) => {
    event.preventDefault();
    setTwoFactorBusy(true);
    setTwoFactorMessage("");
    try {
      await authAPI.enableTwoFactor(twoFactorCode);
      setTwoFactorEnabled(true);
      setSetupSecret("");
      setTwoFactorCode("");
      setTwoFactorMessage("Two-step authentication is enabled.");
    } catch (error) {
      setTwoFactorMessage(error.response?.data?.detail || "Could not verify that code.");
    } finally {
      setTwoFactorBusy(false);
    }
  };

  const disableTwoFactor = async (event) => {
    event.preventDefault();
    setTwoFactorBusy(true);
    setTwoFactorMessage("");
    try {
      await authAPI.disableTwoFactor(twoFactorCode);
      setTwoFactorEnabled(false);
      setTwoFactorCode("");
      setSetupSecret("");
      setTwoFactorMessage("Two-step authentication is disabled.");
    } catch (error) {
      setTwoFactorMessage(error.response?.data?.detail || "Could not verify that code.");
    } finally {
      setTwoFactorBusy(false);
    }
  };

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
      <section className="settings-panel two-factor-panel" aria-labelledby="two-factor-heading">
        <div className="settings-section-heading"><ShieldCheck size={19} /><div><h3 id="two-factor-heading">Two-step authentication</h3><p>Require a code from an authenticator app after signing in with a password or Google.</p></div></div>
        {twoFactorEnabled ? (
          <form onSubmit={disableTwoFactor} className="two-factor-form">
            <p className="two-factor-status"><ShieldCheck size={16} /> Enabled</p>
            <label className="two-factor-label" htmlFor="two-factor-disable-code">Enter an authenticator code to turn it off</label>
            <input id="two-factor-disable-code" className="two-factor-code" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} value={twoFactorCode} onChange={(event) => setTwoFactorCode(event.target.value.replace(/\D/g, "").slice(0, 6))} required />
            <button className="settings-save" type="submit" disabled={twoFactorBusy || twoFactorCode.length !== 6}>{twoFactorBusy ? "Please wait…" : "Turn off two-step authentication"}</button>
          </form>
        ) : setupSecret ? (
          <form onSubmit={confirmTwoFactor} className="two-factor-form">
            <ol className="two-factor-steps">
              <li>Open an authenticator app and choose <strong>Add account</strong> or <strong>Enter setup key</strong>.</li>
              <li>Use account name <strong>{user?.email}</strong> and enter this setup key:</li>
            </ol>
            <code className="two-factor-secret">{setupSecret}</code>
            <p className="settings-help"><KeyRound size={15} /> Keep this setup key private. It is only shown during setup.</p>
            <label className="two-factor-label" htmlFor="two-factor-enable-code">Enter the 6-digit code from the app to confirm</label>
            <input id="two-factor-enable-code" className="two-factor-code" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} value={twoFactorCode} onChange={(event) => setTwoFactorCode(event.target.value.replace(/\D/g, "").slice(0, 6))} required />
            <div className="two-factor-actions">
              <button className="settings-save" type="submit" disabled={twoFactorBusy || twoFactorCode.length !== 6}>{twoFactorBusy ? "Please wait…" : "Enable two-step authentication"}</button>
              <button className="two-factor-cancel" type="button" disabled={twoFactorBusy} onClick={() => { setSetupSecret(""); setTwoFactorCode(""); setTwoFactorMessage(""); }}>Cancel setup</button>
            </div>
          </form>
        ) : (
          <div className="two-factor-form">
            <p className="two-factor-status">Not enabled</p>
            <button className="settings-save" type="button" onClick={beginTwoFactorSetup} disabled={twoFactorBusy}>{twoFactorBusy ? "Please wait…" : "Set up authenticator app"}</button>
          </div>
        )}
        {twoFactorMessage && <p className="settings-message" role="status">{twoFactorMessage}</p>}
      </section>
    </section>
  );
}
