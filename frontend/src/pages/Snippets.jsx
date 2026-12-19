import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Plus,
  Search,
  Code2,
  Copy,
  Pencil,
  Trash2,
  X,
  Check,
} from "lucide-react";
import { snippetAPI } from "../services/api";
import "../styles/snippets.css";

const emptySnippet = {
  title: "",
  language: "JavaScript",
  description: "",
  code: "",
};

function Snippets() {
  const [snippets, setSnippets] = useState([]);
  const [search, setSearch] = useState("");
  const [languageFilter, setLanguageFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(emptySnippet);
  const [copiedId, setCopiedId] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadSnippets = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await snippetAPI.getAll();
      setSnippets(response.data);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Could not load snippets. Check that you are signed in and the backend is running."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSnippets();
  }, [loadSnippets]);

  const resetForm = () => {
    setFormData(emptySnippet);
    setEditingId(null);
    setShowForm(false);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    const payload = {
      ...formData,
      title: formData.title.trim(),
      language: formData.language.trim(),
      description: formData.description.trim(),
      code: formData.code,
    };
    try {
      if (editingId) await snippetAPI.update(editingId, payload);
      else await snippetAPI.create(payload);
      resetForm();
      setMessage(editingId ? "Snippet updated." : "Snippet saved.");
      await loadSnippets();
    } catch (err) {
      setError(err.response?.data?.detail || "Could not save this snippet.");
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (snippet) => {
    setFormData({
      title: snippet.title,
      language: snippet.language,
      description: snippet.description,
      code: snippet.code,
    });
    setEditingId(snippet.id);
    setShowForm(true);
  };

  const handleDelete = async (snippet) => {
    if (!window.confirm(`Delete “${snippet.title}”?`)) return;
    setError("");
    setMessage("");
    try {
      await snippetAPI.delete(snippet.id);
      setMessage("Snippet deleted.");
      await loadSnippets();
    } catch (err) {
      setError(err.response?.data?.detail || "Could not delete this snippet.");
    }
  };

  const handleCopy = async (snippet) => {
    try {
      await navigator.clipboard.writeText(snippet.code);
      setCopiedId(snippet.id);
      setMessage("Code copied successfully.");
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      setError("Unable to copy. Please copy the code manually.");
    }
  };

  const filteredSnippets = useMemo(() => {
    const searchText = search.toLowerCase();
    return snippets.filter((snippet) => {
      const matchesSearch = [
        snippet.title,
        snippet.description,
        snippet.code,
      ].some((value) => value.toLowerCase().includes(searchText));
      return (
        matchesSearch &&
        (languageFilter === "All" || snippet.language === languageFilter)
      );
    });
  }, [snippets, search, languageFilter]);

  const languages = ["All", ...new Set(snippets.map((snippet) => snippet.language))];
  const countLanguage = (language) =>
    snippets.filter((snippet) => snippet.language === language).length;

  return (
    <div className="snippets-page">
      <div className="snippets-heading">
        <div>
          <h2>Code Snippets</h2>
          <p>Save, organize and reuse your frequently used code.</p>
        </div>

        <button
          className="snippet-add-btn"
          onClick={() => {
            resetForm();
            setShowForm(true);
          }}
        >
          <Plus size={19} /> New Snippet
        </button>
      </div>

      {error && <p className="snippet-error" role="alert">{error}</p>}
      {message && <p className="snippet-message" role="status">{message}</p>}

      <div className="snippet-stats">
        <div className="snippet-stat-card">
          <Code2 size={24} />
          <div><span>Total Snippets</span><h3>{snippets.length}</h3></div>
        </div>
        <div className="snippet-stat-card"><span>JavaScript</span><h3>{countLanguage("JavaScript")}</h3></div>
        <div className="snippet-stat-card"><span>Python</span><h3>{countLanguage("Python")}</h3></div>
        <div className="snippet-stat-card">
          <span>Other Languages</span>
          <h3>{snippets.filter((s) => !["JavaScript", "Python"].includes(s.language)).length}</h3>
        </div>
      </div>

      <div className="snippets-toolbar">
        <div className="snippet-search">
          <Search size={19} />
          <input
            placeholder="Search snippets or code..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <select value={languageFilter} onChange={(event) => setLanguageFilter(event.target.value)}>
          {languages.map((language) => (
            <option key={language} value={language}>{language === "All" ? "All Languages" : language}</option>
          ))}
        </select>
      </div>

      <div className="snippets-grid">
        {loading ? (
          <p>Loading snippets…</p>
        ) : filteredSnippets.length > 0 ? (
          filteredSnippets.map((snippet) => (
            <div className="snippet-card" key={snippet.id}>
              <div className="snippet-card-header">
                <div className="snippet-title">
                  <div className="snippet-icon"><Code2 size={20} /></div>
                  <div><h3>{snippet.title}</h3><span>{snippet.language}</span></div>
                </div>
                <div className="snippet-actions">
                  <button onClick={() => handleEdit(snippet)} aria-label="Edit snippet"><Pencil size={17} /></button>
                  <button className="snippet-delete" onClick={() => handleDelete(snippet)} aria-label="Delete snippet"><Trash2 size={17} /></button>
                </div>
              </div>
              <p className="snippet-description">{snippet.description || "No description provided."}</p>
              <pre className="snippet-code"><code>{snippet.code}</code></pre>
              <div className="snippet-card-footer">
                <span>Created: {new Date(snippet.created_at).toLocaleDateString()}</span>
                <button className="snippet-copy-btn" onClick={() => handleCopy(snippet)}>
                  {copiedId === snippet.id ? <Check size={16} /> : <Copy size={16} />}
                  {copiedId === snippet.id ? "Copied" : "Copy Code"}
                </button>
              </div>
            </div>
          ))
        ) : (
          <div className="snippet-empty">
            <Code2 size={35} />
            <h3>{snippets.length ? "No snippets found" : "No snippets yet"}</h3>
            <p>{snippets.length ? "Try another search or language." : "Create a snippet to save and reuse your code."}</p>
          </div>
        )}
      </div>

      {showForm && (
        <div className="snippet-form-overlay">
          <form className="snippet-form" onSubmit={handleSubmit}>
            <div className="snippet-form-header">
              <h3>{editingId ? "Edit Snippet" : "Add New Snippet"}</h3>
              <button type="button" onClick={resetForm} aria-label="Close"><X size={21} /></button>
            </div>
            <label>Snippet Title</label>
            <input maxLength="120" value={formData.title} onChange={(event) => setFormData({ ...formData, title: event.target.value })} placeholder="Enter snippet title" required />
            <label>Programming Language</label>
            <select value={formData.language} onChange={(event) => setFormData({ ...formData, language: event.target.value })}>
              <option>JavaScript</option><option>Python</option><option>Java</option><option>C</option><option>C++</option><option>HTML</option><option>CSS</option><option>SQL</option><option>TypeScript</option><option>Other</option>
            </select>
            <label>Description</label>
            <input maxLength="500" value={formData.description} onChange={(event) => setFormData({ ...formData, description: event.target.value })} placeholder="What does this code do?" />
            <label>Code</label>
            <textarea className="snippet-code-input" maxLength="50000" value={formData.code} onChange={(event) => setFormData({ ...formData, code: event.target.value })} placeholder="Paste your code here..." required />
            <div className="snippet-form-actions">
              <button type="button" className="snippet-cancel-btn" onClick={resetForm} disabled={saving}>Cancel</button>
              <button type="submit" className="snippet-save-btn" disabled={saving}>{saving ? "Saving…" : editingId ? "Update Snippet" : "Save Snippet"}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default Snippets;
