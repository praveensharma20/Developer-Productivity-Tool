import { useEffect, useMemo, useState } from "react";
import Editor from "@monaco-editor/react";
import { FileCode2, Plus, Save, Trash2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { snippetAPI } from "../services/api";
import "../styles/code-editor.css";

const languages = [
  { id: "javascript", label: "JavaScript", starter: 'console.log("Hello, world!");' },
  { id: "typescript", label: "TypeScript", starter: 'const greeting: string = "Hello, world!";\nconsole.log(greeting);' },
  { id: "python", label: "Python", starter: 'print("Hello, world!")' },
  { id: "java", label: "Java", starter: 'class Main {\n  public static void main(String[] args) {\n    System.out.println("Hello, world!");\n  }\n}' },
  { id: "c", label: "C", starter: '#include <stdio.h>\n\nint main(void) {\n  printf("Hello, world!\\n");\n  return 0;\n}' },
  { id: "cpp", label: "C++", starter: '#include <iostream>\n\nint main() {\n  std::cout << "Hello, world!\\n";\n}' },
  { id: "html", label: "HTML", starter: '<!doctype html>\n<html>\n  <body>\n    <h1>Hello, world!</h1>\n  </body>\n</html>' },
  { id: "css", label: "CSS", starter: 'body {\n  font-family: sans-serif;\n}' },
  { id: "sql", label: "SQL", starter: "SELECT 'Hello, world!' AS greeting;" },
  { id: "json", label: "JSON", starter: '{\n  "message": "Hello, world!"\n}' },
  { id: "markdown", label: "Markdown", starter: "# Hello, world!" },
];

const createDocument = (language = "javascript", number = 1) => {
  const selected = languages.find((item) => item.id === language) || languages[0];
  const extension = { javascript: "js", typescript: "ts", python: "py", java: "java", c: "c", cpp: "cpp", html: "html", css: "css", sql: "sql", json: "json", markdown: "md" }[selected.id];
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name: `untitled-${number}.${extension}`,
    language: selected.id,
    code: selected.starter,
  };
};

function readDocuments(storageKey) {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || "null");
    if (Array.isArray(saved) && saved.length) return saved;
  } catch {
    // Start with a fresh draft if the saved browser data is invalid.
  }
  return [createDocument()];
}

function CodeEditor() {
  const { user } = useAuth();
  return <CodeEditorWorkspace key={user?.id ?? "local"} userId={user?.id ?? "local"} />;
}

function CodeEditorWorkspace({ userId }) {
  const storageKey = `developer-productivity-editor-${userId}`;
  const initialDocuments = useMemo(() => readDocuments(storageKey), [storageKey]);
  const [documents, setDocuments] = useState(initialDocuments);
  const [activeId, setActiveId] = useState(initialDocuments[0].id);
  const [saveState, setSaveState] = useState("Saved in this browser");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [savingSnippet, setSavingSnippet] = useState(false);
  const activeDocument = useMemo(
    () => documents.find((document) => document.id === activeId) || documents[0],
    [documents, activeId]
  );

  useEffect(() => {
    setSaveState("Saving draft…");
    const timer = window.setTimeout(() => {
      try {
        localStorage.setItem(storageKey, JSON.stringify(documents));
        setSaveState("Saved in this browser");
      } catch {
        setSaveState("Could not save draft");
      }
    }, 300);
    return () => window.clearTimeout(timer);
  }, [documents, storageKey]);

  const updateActive = (changes) => {
    setDocuments((current) => current.map((document) =>
      document.id === activeId ? { ...document, ...changes } : document
    ));
  };

  const addDocument = () => {
    const document = createDocument("javascript", documents.length + 1);
    setDocuments((current) => [...current, document]);
    setActiveId(document.id);
    setMessage("");
    setError("");
  };

  const removeDocument = () => {
    if (documents.length === 1) {
      setError("Keep at least one editor file open.");
      return;
    }
    const remaining = documents.filter((document) => document.id !== activeId);
    setDocuments(remaining);
    setActiveId(remaining[0].id);
    setMessage("");
    setError("");
  };

  const changeLanguage = (language) => {
    updateActive({ language });
    setMessage("");
    setError("");
  };

  const saveAsSnippet = async () => {
    if (!activeDocument?.code.trim()) {
      setError("Add some code before saving it as a snippet.");
      return;
    }
    setSavingSnippet(true);
    setError("");
    setMessage("");
    try {
      const label = languages.find((item) => item.id === activeDocument.language)?.label || "Other";
      await snippetAPI.create({
        title: activeDocument.name.trim().slice(0, 120) || "Untitled code",
        language: label,
        description: "Saved from the online code editor.",
        code: activeDocument.code,
      });
      setMessage("Saved to Code Snippets.");
    } catch (err) {
      setError(err.response?.data?.detail || "Could not save this as a snippet.");
    } finally {
      setSavingSnippet(false);
    }
  };

  if (!activeDocument) return null;

  return (
    <section className="code-editor-page">
      <header className="code-editor-heading">
        <div>
          <h2>Online Code Editor</h2>
          <p>Write code with syntax highlighting. Drafts save in this browser.</p>
        </div>
        <button className="editor-primary-button" onClick={addDocument}><Plus size={17} /> New file</button>
      </header>

      {message && <div className="editor-notice" role="status">{message}</div>}
      {error && <div className="editor-error" role="alert">{error}</div>}

      <div className="editor-workspace">
        <div className="editor-toolbar">
          <div className="editor-file-name">
            <FileCode2 size={18} />
            <input
              aria-label="File name"
              value={activeDocument.name}
              maxLength={120}
              onChange={(event) => updateActive({ name: event.target.value })}
            />
          </div>
          <label className="editor-language">
            <span>Language</span>
            <select value={activeDocument.language} onChange={(event) => changeLanguage(event.target.value)}>
              {languages.map((language) => <option key={language.id} value={language.id}>{language.label}</option>)}
            </select>
          </label>
          <span className="editor-save-state"><Save size={15} /> {saveState}</span>
          <button className="editor-delete-button" onClick={removeDocument} aria-label="Close and delete this draft"><Trash2 size={17} /></button>
        </div>

        <Editor
          height="min(66vh, 680px)"
          language={activeDocument.language}
          theme="vs-dark"
          value={activeDocument.code}
          onChange={(value) => updateActive({ code: value ?? "" })}
          options={{
            automaticLayout: true,
            minimap: { enabled: false },
            fontSize: 14,
            tabSize: 2,
            wordWrap: "on",
            scrollBeyondLastLine: false,
            padding: { top: 16 },
          }}
        />

        <div className="editor-footer">
          <div className="editor-tabs" aria-label="Open draft files">
            {documents.map((document) => (
              <button
                key={document.id}
                className={document.id === activeId ? "active" : ""}
                onClick={() => { setActiveId(document.id); setMessage(""); setError(""); }}
              >
                <FileCode2 size={14} /> {document.name || "untitled"}
              </button>
            ))}
          </div>
          <button className="editor-primary-button" onClick={saveAsSnippet} disabled={savingSnippet}>
            {savingSnippet ? "Saving…" : "Save as snippet"}
          </button>
        </div>
      </div>
      <p className="editor-storage-note">Drafts are stored only in this browser. Use “Save as snippet” to save code to your account.</p>
    </section>
  );
}

export default CodeEditor;
