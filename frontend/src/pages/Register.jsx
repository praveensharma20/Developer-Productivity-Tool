
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { GoogleLogin } from "@react-oauth/google";
import { User, Mail, Lock, Eye, EyeOff } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import "../styles/auth.css";

function Register() {
  const { register, googleLogin } = useAuth();
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");

    if (formData.password !== formData.confirmPassword) {
      setMessage("Passwords do not match.");
      return;
    }

    if (formData.password.length < 12) {
      setMessage("Password must contain at least 12 characters.");
      return;
    }

    setLoading(true);

    try {
      await register({
        full_name: formData.name,
        email: formData.email,
        password: formData.password,
      });

      setMessage("Account created successfully. Please sign in.");

      setFormData({
        name: "",
        email: "",
        password: "",
        confirmPassword: "",
      });
    } catch (error) {
      const detail = error.response?.data?.detail;

      if (Array.isArray(detail)) {
        setMessage(detail.map((item) => item.msg).join(", "));
      } else {
        setMessage(detail || "Registration failed. Please try again.");
      }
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
      await googleLogin(credentialResponse.credential);
      navigate("/dashboard", { replace: true });
    } catch (error) {
      setMessage(
        error.response?.data?.detail ||
          "Google registration failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card register-card">
        <div className="auth-brand">
          <div className="brand-icon">
            <img src="/app-logo.jpeg" alt="Developer Productivity Tool" />
          </div>
          <h1>DevProductivity</h1>
          <p>Your development workspace starts here.</p>
        </div>

        <div className="auth-heading">
          <h2>Create your account</h2>
          <p>Join your team and manage your coding activities.</p>
        </div>

        <form onSubmit={handleSubmit}>
          <label htmlFor="name">Full name</label>
          <div className="auth-input">
            <User size={18} />
            <input
              id="name"
              name="name"
              type="text"
              placeholder="Enter your full name"
              value={formData.name}
              onChange={handleChange}
              required
              maxLength={100}
            />
          </div>

          <label htmlFor="register-email">Email address</label>
          <div className="auth-input">
            <Mail size={18} />
            <input
              id="register-email"
              name="email"
              type="email"
              placeholder="you@example.com"
              value={formData.email}
              onChange={handleChange}
              required
            />
          </div>

          <label htmlFor="role">Account role</label>
          <select
            id="role"
            className="auth-select"
            value="developer"
            disabled
          >
            <option value="developer">Developer</option>
          </select>

          <label htmlFor="register-password">Password</label>
          <div className="auth-input">
            <Lock size={18} />
            <input
              id="register-password"
              name="password"
              type={showPassword ? "text" : "password"}
              placeholder="Create a password"
              value={formData.password}
              onChange={handleChange}
              required
              minLength={12}
              maxLength={128}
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

          <label htmlFor="confirm-password">Confirm password</label>
          <div className="auth-input">
            <Lock size={18} />
            <input
              id="confirm-password"
              name="confirmPassword"
              type="password"
              placeholder="Confirm your password"
              value={formData.confirmPassword}
              onChange={handleChange}
              required
              minLength={12}
              maxLength={128}
            />
          </div>

          <button
            type="submit"
            className="auth-button"
            disabled={loading}
          >
            {loading ? "Creating Account..." : "Create Account"}
          </button>
        </form>

        <div className="auth-divider">
          <span>OR</span>
        </div>

        <div className="google-login">
          <GoogleLogin
            onSuccess={handleGoogleSuccess}
            onError={() =>
              setMessage("Google registration was unsuccessful.")
            }
            theme="outline"
            size="large"
            shape="rectangular"
            text="continue_with"
            width="320"
          />
        </div>

        {message && <p className="auth-message">{message}</p>}

        <div className="auth-footer">
          Already have an account? <Link to="/login">Sign in</Link>
        </div>
      </div>
    </div>
  );
}

export default Register;
