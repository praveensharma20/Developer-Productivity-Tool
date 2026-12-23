import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Lock, Mail } from "lucide-react";
import { authAPI } from "../services/api";
import "../styles/auth.css";

function PasswordRecovery() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") || "";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setMessage("");
    setError("");
    setLoading(true);
    try {
      if (token) {
        const response = await authAPI.confirmPasswordReset(token, password);
        setMessage(response.data.message);
      } else {
        const response = await authAPI.requestPasswordReset(email);
        setMessage(response.data.message);
      }
    } catch (err) {
      setError(err.response?.data?.detail || "Could not complete the password reset request.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          <div className="brand-icon"><img src="/app-logo.jpeg" alt="Developer Productivity Tool" /></div>
          <h1>DevProductivity</h1>
          <p>Recover access to your account.</p>
        </div>
        <div className="auth-heading">
          <h2>{token ? "Choose a new password" : "Forgot your password?"}</h2>
          <p>{token ? "Use a new password with at least 12 characters." : "Enter your account email and we’ll send reset instructions."}</p>
        </div>
        <form onSubmit={submit}>
          {token ? (
            <>
              <label htmlFor="new-password">New password</label>
              <div className="auth-input"><Lock size={18} /><input id="new-password" type="password" minLength={12} maxLength={128} required value={password} onChange={(event) => setPassword(event.target.value)} /></div>
            </>
          ) : (
            <>
              <label htmlFor="recovery-email">Email address</label>
              <div className="auth-input"><Mail size={18} /><input id="recovery-email" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" /></div>
            </>
          )}
          <button className="auth-button" type="submit" disabled={loading}>{loading ? "Please wait…" : token ? "Reset password" : "Send reset instructions"}</button>
          {error && <p className="auth-message" role="alert">{error}</p>}
          {message && <p className="auth-message" role="status">{message}</p>}
        </form>
        <div className="auth-footer"><Link to="/login">Back to sign in</Link></div>
      </div>
    </div>
  );
}

export default PasswordRecovery;
