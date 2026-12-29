import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowUpRight, Check, Eye, EyeOff, Lock, Mail, ShieldCheck } from "lucide-react";
import { GoogleLogin } from "@react-oauth/google";
import { useAuth } from "../context/AuthContext";
import "../styles/auth.css";

function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, googleLogin, verifyTwoFactorLogin } = useAuth();

  const redirectPath = location.state?.from?.pathname || "/dashboard";

  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [challengeToken, setChallengeToken] = useState("");
  const [authenticatorCode, setAuthenticatorCode] = useState("");

  const finishOrRequestCode = (result) => {
    if (result.mfa_required) {
      setChallengeToken(result.challenge_token);
      setMessage("");
      return;
    }
    navigate(redirectPath, { replace: true });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setLoading(true);

    try {
      const result = await login(email, password);
      finishOrRequestCode(result);
    } catch (error) {
      const detail = error.response?.data?.detail;

      if (Array.isArray(detail)) {
        setMessage(detail.map((item) => item.msg).join(", "));
      } else {
        setMessage(detail || "Login failed. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyTwoFactor = async (event) => {
    event.preventDefault();
    setMessage("");
    setLoading(true);
    try {
      await verifyTwoFactorLogin(challengeToken, authenticatorCode);
      navigate(redirectPath, { replace: true });
    } catch (error) {
      setMessage(error.response?.data?.detail || "Could not verify that code. Try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSuccess = async (credentialResponse) => {
    if (!credentialResponse.credential) {
      setMessage("Google did not return a login credential.");
      return;
    }

    setMessage("");
    setLoading(true);

    try {
      const result = await googleLogin(credentialResponse.credential);
      finishOrRequestCode(result);
    } catch (error) {
      setMessage(
        error.response?.data?.detail ||
        "Google login failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-layout">
        <section className="auth-story" aria-label="Developer Productivity workspace">
          <div className="auth-story-brand">
            <div className="brand-icon"><img src="/app-logo.jpeg" alt="" /></div>
            <div><strong>DevProductivity</strong><span>Developer Workspace</span></div>
          </div>
          <div className="auth-story-copy">
            <span className="auth-eyebrow"><span /> YOUR WORKSPACE, IN FOCUS</span>
            <h1>Make room for your best work.</h1>
            <p>Plan projects, keep tasks moving, and protect time for focused development.</p>
          </div>
          <div className="auth-preview" aria-hidden="true">
            <div className="auth-preview-top"><span>Workspace overview</span><ArrowUpRight size={17} /></div>
            <div className="auth-preview-stat"><div className="auth-preview-icon"><Check size={17} /></div><div><strong>Work that moves forward</strong><span>Projects and tasks, together</span></div></div>
            <div className="auth-preview-progress"><span /><span /><span /></div>
            <div className="auth-preview-bottom"><ShieldCheck size={15} /><span>One secure place for your workflow</span></div>
          </div>
          <p className="auth-story-foot">Built for the way developers work.</p>
        </section>
        <div className="auth-card">

        <div className="auth-heading">
          <span className="auth-heading-kicker">{challengeToken ? "SECURITY CHECK" : "YOUR WORKSPACE AWAITS"}</span>
          <h2>{challengeToken ? "Verify it’s you" : "Welcome back!"}</h2>
          <p>{challengeToken ? "Enter the 6-digit code from your authenticator app." : "Sign in to continue to your workspace."}</p>
        </div>

        <form onSubmit={challengeToken ? handleVerifyTwoFactor : handleSubmit}>
          {challengeToken ? (
            <>
              <label htmlFor="authenticator-code">Authenticator code</label>
              <div className="auth-input">
                <Lock size={18} />
                <input
                  id="authenticator-code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  placeholder="6-digit code"
                  value={authenticatorCode}
                  onChange={(event) => {
                    setAuthenticatorCode(event.target.value.replace(/\D/g, "").slice(0, 6));
                    setMessage("");
                  }}
                  required
                  autoFocus
                />
              </div>
              <button className="auth-button" type="submit" disabled={loading || authenticatorCode.length !== 6}>
                {loading ? "Verifying…" : "Verify and sign in"}
              </button>
              <button
                className="auth-secondary-button"
                type="button"
                disabled={loading}
                onClick={() => { setChallengeToken(""); setAuthenticatorCode(""); setMessage(""); }}
              >
                Back to sign in
              </button>
            </>
          ) : <>
          <label htmlFor="email">Email address</label>
          <div className="auth-input">
            <Mail size={18} />
            <input
              id="email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <label htmlFor="password">Password</label>
          <div className="auth-input">
            <Lock size={18} />
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowPassword(!showPassword)}
              aria-label="Toggle password visibility"
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          <div className="auth-options">
            <label className="remember-option">
              <input type="checkbox" />
              Remember me
            </label>
            <Link to="/forgot-password">Forgot password?</Link>
          </div>

          <button
            type="submit"
            className="auth-button"
            disabled={loading}
          >
            {loading ? "Signing In..." : "Sign In"}
          </button>
          </>}
        </form>

        {!challengeToken && <>
          <div className="auth-divider"><span>OR</span></div>
          <div className="google-login">
            <GoogleLogin
              onSuccess={handleGoogleSuccess}
              onError={() => setMessage("Google login was unsuccessful.")}
              theme="outline"
              size="large"
              shape="rectangular"
              text="continue_with"
              use_fedcm_for_button={false}
              width="320"
            />
          </div>
        </>}

        {message && <p className="auth-message">{message}</p>}

        <div className="auth-footer">
          Don't have an account? <Link to="/register">Create account</Link>
        </div>
        <div className="auth-card-security"><ShieldCheck size={15} /> Secure sign-in for your developer workspace</div>
      </div>
      </div>
    </div>
  );
}

export default Login;
