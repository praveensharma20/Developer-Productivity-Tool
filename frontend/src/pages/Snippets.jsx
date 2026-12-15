
import { useState } from "react";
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
import "../styles/snippets.css";

const initialSnippets = [
  {
    id: 1,
    title: "Python Hello World",
    language: "Python",
    description: "Basic Python program.",
    code: 'print("Hello, World!")',
    createdAt: "2026-12-10",
  },
  {
    id: 2,
    title: "React useState Example",
    language: "JavaScript",
    description: "A simple React state example.",
    code: `import { useState } from "react";

function Counter() {
  const [count, setCount] = useState(0);

  return (
    <button onClick={() => setCount(count + 1)}>
      Count: {count}
    </button>
  );
}

export default Counter;`,
    createdAt: "2026-12-11",
  },
  {
    id: 3,
    title: "CSS Center Content",
    language: "CSS",
    description: "Center an element using Flexbox.",
    code: `.container {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
}`,
    createdAt: "2026-12-12",
  },
  {
    id: 4,
    title: "Python List Comprehension",
    language: "Python",
    description: "Create a list of squared numbers.",
    code: "numbers = [1, 2, 3, 4, 5]\nsquares = [n ** 2 for n in numbers]\nprint(squares)",
    createdAt: "2026-12-13",
  },
];

const emptySnippet = {
  title: "",
  language: "JavaScript",
  description: "",
  code: "",
};

function Snippets() {
  const [snippets, setSnippets] = useState(initialSnippets);
  const [search, setSearch] = useState("");
  const [languageFilter, setLanguageFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(emptySnippet);
  const [copiedId, setCopiedId] = useState(null);
  const [message, setMessage] = useState("");

  const resetForm = () => {
    setFormData(emptySnippet);
    setEditingId(null);
    setShowForm(false);
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (editingId) {
      setSnippets((current) =>
        current.map((snippet) =>
          snippet.id === editingId
            ? { ...snippet, ...formData }
            : snippet
        )
      );
    } else {
      setSnippets((current) => [
        ...current,
        {
          ...formData,
          id: Date.now(),
          createdAt: new Date().toISOString().slice(0, 10),
        },
      ]);
    }

    resetForm();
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

  const handleDelete = (id) => {
    if (window.confirm("Delete this code snippet?")) {
      setSnippets((current) =>
        current.filter((snippet) => snippet.id !== id)
      );
    }
  };

  const handleCopy = async (snippet) => {
    try {
      await navigator.clipboard.writeText(snippet.code);
      setCopiedId(snippet.id);
      setMessage("Code copied successfully!");

      setTimeout(() => {
        setCopiedId(null);
        setMessage("");
      }, 2000);
    } catch {
      setMessage("Unable to copy. Please copy the code manually.");
    }
  };

  const filteredSnippets = snippets.filter((snippet) => {
    const searchText = search.toLowerCase();

    const matchesSearch =
      snippet.title.toLowerCase().includes(searchText) ||
      snippet.description.toLowerCase().includes(searchText) ||
      snippet.code.toLowerCase().includes(searchText);

    const matchesLanguage =
      languageFilter === "All" ||
      snippet.language === languageFilter;

    return matchesSearch && matchesLanguage;
  });

  const languages = [
    "All",
    ...new Set(snippets.map((snippet) => snippet.language)),
  ];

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
          <Plus size={19} />
          New Snippet
        </button>
      </div>

      <div className="snippet-stats">
        <div className="snippet-stat-card">
          <Code2 size={24} />
          <div>
            <span>Total Snippets</span>
            <h3>{snippets.length}</h3>
          </div>
        </div>

        <div className="snippet-stat-card">
          <span>JavaScript</span>
          <h3>
            {snippets.filter((s) => s.language === "JavaScript").length}
          </h3>
        </div>

        <div className="snippet-stat-card">
          <span>Python</span>
          <h3>
            {snippets.filter((s) => s.language === "Python").length}
          </h3>
        </div>

        <div className="snippet-stat-card">
          <span>Other Languages</span>
          <h3>
            {snippets.filter(
              (s) => !["JavaScript", "Python"].includes(s.language)
            ).length}
          </h3>
        </div>
      </div>

      <div className="snippets-toolbar">
        <div className="snippet-search">
          <Search size={19} />
          <input
            placeholder="Search snippets or code..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          value={languageFilter}
          onChange={(e) => setLanguageFilter(e.target.value)}
        >
          {languages.map((language) => (
            <option key={language} value={language}>
              {language === "All" ? "All Languages" : language}
            </option>
          ))}
        </select>
      </div>

      {message && (
        <p className="snippet-message" role="status">
          {message}
        </p>
      )}

      <div className="snippets-grid">
        {filteredSnippets.length > 0 ? (
          filteredSnippets.map((snippet) => (
            <div className="snippet-card" key={snippet.id}>
              <div className="snippet-card-header">
                <div className="snippet-title">
                  <div className="snippet-icon">
                    <Code2 size={20} />
                  </div>
                  <div>
                    <h3>{snippet.title}</h3>
                    <span>{snippet.language}</span>
                  </div>
                </div>

                <div className="snippet-actions">
                  <button
                    onClick={() => handleEdit(snippet)}
                    aria-label="Edit snippet"
                  >
                    <Pencil size={17} />
                  </button>
                  <button
                    className="snippet-delete"
                    onClick={() => handleDelete(snippet.id)}
                    aria-label="Delete snippet"
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              </div>

              <p className="snippet-description">
                {snippet.description || "No description provided."}
              </p>

              <pre className="snippet-code">
                <code>{snippet.code}</code>
              </pre>

              <div className="snippet-card-footer">
                <span>Created: {snippet.createdAt}</span>

                <button
                  className="snippet-copy-btn"
                  onClick={() => handleCopy(snippet)}
                >
                  {copiedId === snippet.id ? (
                    <Check size={16} />
                  ) : (
                    <Copy size={16} />
                  )}
                  {copiedId === snippet.id ? "Copied" : "Copy Code"}
                </button>
              </div>
            </div>
          ))
        ) : (
          <div className="snippet-empty">
            <Code2 size={35} />
            <h3>No snippets found</h3>
            <p>Try another search or create a new snippet.</p>
          </div>
        )}
      </div>

      {showForm && (
        <div className="snippet-form-overlay">
          <form className="snippet-form" onSubmit={handleSubmit}>
            <div className="snippet-form-header">
              <h3>{editingId ? "Edit Snippet" : "Add New Snippet"}</h3>
              <button type="button" onClick={resetForm}>
                <X size={21} />
              </button>
            </div>

            <label>Snippet Title</label>
            <input
              value={formData.title}
              onChange={(e) =>
                setFormData({ ...formData, title: e.target.value })
              }
              placeholder="Enter snippet title"
              required
            />

            <label>Programming Language</label>
            <select
              value={formData.language}
              onChange={(e) =>
                setFormData({ ...formData, language: e.target.value })
              }
            >
              <option>JavaScript</option>
              <option>Python</option>
              <option>Java</option>
              <option>C</option>
              <option>C++</option>
              <option>HTML</option>
              <option>CSS</option>
              <option>SQL</option>
              <option>TypeScript</option>
              <option>Other</option>
            </select>

            <label>Description</label>
            <input
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              placeholder="What does this code do?"
            />

            <label>Code</label>
            <textarea
              className="snippet-code-input"
              value={formData.code}
              onChange={(e) =>
                setFormData({ ...formData, code: e.target.value })
              }
              placeholder="Paste your code here..."
              required
            />

            <div className="snippet-form-actions">
              <button
                type="button"
                className="snippet-cancel-btn"
                onClick={resetForm}
              >
                Cancel
              </button>
              <button type="submit" className="snippet-save-btn">
                {editingId ? "Update Snippet" : "Save Snippet"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default Snippets;
