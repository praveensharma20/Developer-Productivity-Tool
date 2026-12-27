import { useEffect, useState } from "react";
import { BadgeCheck, Mail, Save, ShieldCheck, UserRound } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import "../styles/profile.css";

const roleLabels = {
  admin: "Administrator",
  team_leader: "Team leader",
  developer: "Developer",
};

export default function Profile() {
  const { user, updateProfile } = useAuth();
  const [fullName, setFullName] = useState(user?.full_name || "");
  const [message, setMessage] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setFullName(user?.full_name || "");
  }, [user?.full_name]);

  const saveProfile = async (event) => {
    event.preventDefault();
    const cleanName = fullName.trim();
    if (!cleanName) {
      setMessage({ type: "error", text: "Enter a name before saving." });
      return;
    }
    if (cleanName === user?.full_name) {
      setMessage({ type: "success", text: "Your profile is already up to date." });
      return;
    }

    setSaving(true);
    setMessage(null);
    try {
      await updateProfile({ full_name: cleanName });
      setMessage({ type: "success", text: "Profile updated successfully." });
    } catch (error) {
      const detail = error?.response?.data?.detail;
      setMessage({
        type: "error",
        text: typeof detail === "string" ? detail : "Could not save your profile. Please try again.",
      });
    } finally {
      setSaving(false);
    }
  };

  const role = roleLabels[user?.role] || "Member";

  return (
    <section className="profile-page">
      <header className="profile-heading">
        <div>
          <h1>Profile</h1>
          <p>Manage the details shown in your workspace.</p>
        </div>
      </header>

      <div className="profile-grid">
        <section className="profile-panel profile-summary" aria-labelledby="profile-summary-heading">
          <div className="profile-avatar" aria-hidden="true">
            {user?.full_name?.trim()?.charAt(0)?.toUpperCase() || <UserRound size={30} />}
          </div>
          <h2 id="profile-summary-heading">{user?.full_name || "Workspace member"}</h2>
          <p className="profile-role"><ShieldCheck size={16} />{role}</p>
          <div className={`profile-status ${user?.is_active ? "is-active" : "is-inactive"}`}>
            <span />{user?.is_active ? "Active account" : "Inactive account"}
          </div>
          <p className="profile-summary-note">Your role and account access are managed by your workspace administrator.</p>
        </section>

        <section className="profile-panel profile-details" aria-labelledby="profile-details-heading">
          <div className="profile-section-heading">
            <div className="profile-section-icon"><UserRound size={18} /></div>
            <div>
              <h2 id="profile-details-heading">Personal details</h2>
              <p>Update your display name. Your email and role are managed separately.</p>
            </div>
          </div>

          <form onSubmit={saveProfile}>
            <label className="profile-field">
              Full name
              <input
                type="text"
                value={fullName}
                onChange={(event) => { setFullName(event.target.value); setMessage(null); }}
                maxLength={100}
                autoComplete="name"
                required
              />
              <span className="profile-field-hint">This name appears in your navigation and team views.</span>
            </label>

            <label className="profile-field">
              Email address
              <span className="profile-readonly"><Mail size={16} />{user?.email || "—"}<span className="profile-readonly-label">Read only</span></span>
            </label>

            <label className="profile-field">
              Workspace role
              <span className="profile-readonly"><BadgeCheck size={16} />{role}<span className="profile-readonly-label">Managed by admin</span></span>
            </label>

            {message && <p className={`profile-message ${message.type}`} role="status">{message.text}</p>}

            <button className="profile-save" type="submit" disabled={saving}>
              <Save size={16} />{saving ? "Saving…" : "Save changes"}
            </button>
          </form>
        </section>
      </div>
    </section>
  );
}
