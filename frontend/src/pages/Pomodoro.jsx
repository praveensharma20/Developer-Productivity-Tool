import { useEffect, useState } from "react";
import { Pause, Play, RotateCcw, SkipForward, Timer } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import "../styles/pomodoro.css";

const DEFAULT_PREFERENCES = { focusMinutes: 25, breakMinutes: 5 };

function readPreferences(storageKey) {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || "null");
    return {
      focusMinutes: Number.isInteger(saved?.focusMinutes) && saved.focusMinutes >= 1 && saved.focusMinutes <= 120 ? saved.focusMinutes : DEFAULT_PREFERENCES.focusMinutes,
      breakMinutes: Number.isInteger(saved?.breakMinutes) && saved.breakMinutes >= 1 && saved.breakMinutes <= 60 ? saved.breakMinutes : DEFAULT_PREFERENCES.breakMinutes,
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

function readCompletedCount(storageKey) {
  try {
    const saved = Number(localStorage.getItem(storageKey));
    return Number.isFinite(saved) && saved >= 0 ? saved : 0;
  } catch {
    return 0;
  }
}

function Pomodoro() {
  const { user } = useAuth();
  const storageKey = `developer-productivity-pomodoro-${user?.id ?? "local"}`;
  const preferencesKey = `developer-productivity-settings-${user?.id ?? "local"}`;
  const [preferences] = useState(() => readPreferences(preferencesKey));
  const focusSeconds = preferences.focusMinutes * 60;
  const breakSeconds = preferences.breakMinutes * 60;
  const [mode, setMode] = useState("focus");
  const [remaining, setRemaining] = useState(focusSeconds);
  const [running, setRunning] = useState(false);
  const [completed, setCompleted] = useState(() => readCompletedCount(storageKey));
  const [notice, setNotice] = useState("");
  const duration = mode === "focus" ? focusSeconds : breakSeconds;

  useEffect(() => {
    if (!running) return undefined;
    const interval = window.setInterval(() => {
      setRemaining((seconds) => Math.max(0, seconds - 1));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [running]);

  useEffect(() => {
    if (!running || remaining !== 0) return;
    setRunning(false);
    if (mode === "focus") {
      const nextCount = completed + 1;
      setCompleted(nextCount);
      try {
        localStorage.setItem(storageKey, String(nextCount));
      } catch {
        // The timer still works if browser storage is unavailable.
      }
      setMode("break");
      setRemaining(breakSeconds);
      setNotice(`Focus session complete. Take a ${preferences.breakMinutes}-minute break.`);
    } else {
      setMode("focus");
      setRemaining(focusSeconds);
      setNotice("Break complete. Ready for another focus session?");
    }
  }, [breakSeconds, completed, focusSeconds, mode, preferences.breakMinutes, remaining, running, storageKey]);

  const reset = () => {
    setRunning(false);
    setRemaining(duration);
    setNotice("");
  };

  const skip = () => {
    setRunning(false);
    if (mode === "focus") {
      setMode("break");
      setRemaining(breakSeconds);
      setNotice(`Switched to a ${preferences.breakMinutes}-minute break.`);
    } else {
      setMode("focus");
      setRemaining(focusSeconds);
      setNotice(`Switched to a ${preferences.focusMinutes}-minute focus session.`);
    }
  };

  const minutes = String(Math.floor(remaining / 60)).padStart(2, "0");
  const seconds = String(remaining % 60).padStart(2, "0");
  const progress = ((duration - remaining) / duration) * 100;

  return (
    <section className="pomodoro-page">
      <header className="pomodoro-heading">
        <div>
          <h2>Pomodoro Timer</h2>
          <p>Focus for {preferences.focusMinutes} minutes, then take a {preferences.breakMinutes}-minute break.</p>
        </div>
      </header>

      <div className="pomodoro-card">
        <div className="pomodoro-mode" role="status">
          <Timer size={18} /> {mode === "focus" ? "Focus session" : "Break time"}
        </div>
        <div className="pomodoro-clock" aria-label={`${minutes} minutes ${seconds} seconds remaining`}>
          <div className="pomodoro-clock-inner">
            <span>{minutes}:{seconds}</span>
            <small>{mode === "focus" ? "Time to focus" : "Take a breather"}</small>
          </div>
          <svg className="pomodoro-ring" viewBox="0 0 220 220" aria-hidden="true">
            <circle className="pomodoro-ring-track" cx="110" cy="110" r="100" />
            <circle
              className="pomodoro-ring-progress"
              cx="110"
              cy="110"
              r="100"
              style={{ strokeDasharray: `${(progress / 100) * 628} 628` }}
            />
          </svg>
        </div>
        <div className="pomodoro-controls">
          <button className="pomodoro-main-button" onClick={() => { setRunning((value) => !value); setNotice(""); }}>
            {running ? <Pause size={18} /> : <Play size={18} />}
            {running ? "Pause" : "Start"}
          </button>
          <button className="pomodoro-secondary-button" onClick={reset} aria-label="Reset timer">
            <RotateCcw size={17} /> Reset
          </button>
          <button className="pomodoro-secondary-button" onClick={skip} aria-label="Skip to the next interval">
            <SkipForward size={17} /> Skip
          </button>
        </div>
        {notice && <p className="pomodoro-notice" role="status">{notice}</p>}
        <p className="pomodoro-count">Completed focus sessions: <strong>{completed}</strong></p>
      </div>
      <p className="pomodoro-note">The timer and session count are saved only in this browser.</p>
    </section>
  );
}

export default Pomodoro;
