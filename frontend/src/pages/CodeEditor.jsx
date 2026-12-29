
import { useEffect, useMemo, useRef, useState } from "react";
import Editor from "@monaco-editor/react";
import {
  FileCode2,
  Plus,
  Save,
  Trash2,
  Play,
  Terminal,
  Eraser,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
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

  const extension = {
    javascript: "js",
    typescript: "ts",
    python: "py",
    java: "java",
    c: "c",
    cpp: "cpp",
    html: "html",
    css: "css",
    sql: "sql",
    json: "json",
    markdown: "md",
  }[selected.id];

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
    // Start with a fresh draft if saved browser data is invalid.
  }

  return [createDocument()];
}

function formatOutput(value) {
  if (typeof value === "string") return value;

  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

function CodeEditor() {
  const { user } = useAuth();

  return (
    <CodeEditorWorkspace
      key={user?.id ?? "local"}
      userId={user?.id ?? "local"}
    />
  );
}

function CodeEditorWorkspace({ userId }) {
  const storageKey = `developer-productivity-editor-${userId}`;

  const initialDocuments = useMemo(
    () => readDocuments(storageKey),
    [storageKey]
  );

  const [documents, setDocuments] = useState(initialDocuments);
  const [activeId, setActiveId] = useState(initialDocuments[0].id);
  const [saveState, setSaveState] = useState("Saved in this browser");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [savingSnippet, setSavingSnippet] = useState(false);

  const [output, setOutput] = useState([]);
  const [running, setRunning] = useState(false);
  const [pythonReady, setPythonReady] = useState(false);
  const [pythonStatus, setPythonStatus] = useState("Python is not initialized.");
  const [pythonWorkerVersion, setPythonWorkerVersion] = useState(0);

  const iframeRef = useRef(null);
  const pythonWorkerRef = useRef(null);
  const runIdRef = useRef(null);
  const timeoutRef = useRef(null);

  const activeDocument = useMemo(
    () => documents.find((document) => document.id === activeId) || documents[0],
    [documents, activeId]
  );

  // Save editor drafts automatically.
  useEffect(() => {
    setSaveState("Saving draft...");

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

  // Initialize Python only when a Python file is selected.
  useEffect(() => {
    if (activeDocument?.language !== "python") {
      setPythonReady(false);
      setPythonStatus("Python is not initialized.");
      return;
    }

    setPythonReady(false);
    setPythonStatus("Loading Python runtime...");

    const worker = new Worker(
      new URL("../workers/python.worker.js", import.meta.url),
      { type: "module" }
    );

    pythonWorkerRef.current = worker;

    worker.onmessage = (event) => {
      const data = event.data;

      if (data.type === "ready") {
        setPythonReady(true);
        setPythonStatus("Python is ready.");
        return;
      }

      if (data.type === "initialization-error") {
        setPythonReady(false);
        setPythonStatus("Python initialization failed.");
        setError(data.message);
        return;
      }

      if (!data.runId || data.runId !== runIdRef.current) return;

      if (data.type === "output" || data.type === "result") {
        setOutput((current) => [
          ...current,
          { type: "output", text: data.output },
        ]);
      }

      if (data.type === "error") {
        setOutput((current) => [
          ...current,
          { type: "error", text: data.output },
        ]);
      }

      if (data.type === "execution-error") {
        setOutput((current) => [
          ...current,
          { type: "error", text: data.output },
        ]);

        setRunning(false);
        runIdRef.current = null;
        window.clearTimeout(timeoutRef.current);
      }

      if (data.type === "completed") {
        setOutput((current) => [
          ...current,
          { type: "success", text: "Execution completed." },
        ]);

        setRunning(false);
        runIdRef.current = null;
        window.clearTimeout(timeoutRef.current);
      }
    };

    worker.onerror = (event) => {
      setPythonStatus("Python worker failed.");
      setError(event.message || "Python worker encountered an error.");
      setRunning(false);
      runIdRef.current = null;
      window.clearTimeout(timeoutRef.current);
    };

    return () => {
      worker.terminate();

      if (pythonWorkerRef.current === worker) {
        pythonWorkerRef.current = null;
      }

      window.clearTimeout(timeoutRef.current);
      runIdRef.current = null;
      setPythonReady(false);
    };
  }, [activeDocument?.language, pythonWorkerVersion]);

  // Receive output from the JavaScript sandbox.
  useEffect(() => {
    const handleExecutionMessage = (event) => {
      if (!iframeRef.current) return;
      if (event.source !== iframeRef.current.contentWindow) return;

      const data = event.data;

      if (!data || data.runId !== runIdRef.current) return;

      if (data.type === "output") {
        setOutput((current) => [
          ...current,
          { type: "output", text: data.text },
        ]);
      }

      if (data.type === "error") {
        setOutput((current) => [
          ...current,
          { type: "error", text: data.text },
        ]);

        setRunning(false);
        runIdRef.current = null;
        window.clearTimeout(timeoutRef.current);
      }

      if (data.type === "done") {
        setOutput((current) => [
          ...current,
          { type: "success", text: "Execution completed." },
        ]);

        setRunning(false);
        runIdRef.current = null;
        window.clearTimeout(timeoutRef.current);
      }
    };

    window.addEventListener("message", handleExecutionMessage);

    return () => {
      window.removeEventListener("message", handleExecutionMessage);
      window.clearTimeout(timeoutRef.current);
    };
  }, []);

  const updateActive = (changes) => {
    setDocuments((current) =>
      current.map((document) =>
        document.id === activeId
          ? { ...document, ...changes }
          : document
      )
    );
  };

  const stopExecution = () => {
    window.clearTimeout(timeoutRef.current);
    runIdRef.current = null;

    if (iframeRef.current) {
      iframeRef.current.srcdoc = "";
    }

    setRunning(false);
  };

  const addDocument = () => {
    const document = createDocument("javascript", documents.length + 1);

    setDocuments((current) => [...current, document]);
    setActiveId(document.id);
    setMessage("");
    setError("");
    setOutput([]);
  };

  const removeDocument = () => {
    if (documents.length === 1) {
      setError("Keep at least one editor file open.");
      return;
    }

    stopExecution();

    const remaining = documents.filter(
      (document) => document.id !== activeId
    );

    setDocuments(remaining);
    setActiveId(remaining[0].id);
    setMessage("");
    setError("");
    setOutput([]);
  };

  const changeLanguage = (language) => {
    stopExecution();
    updateActive({ language });
    setMessage("");
    setError("");
    setOutput([]);
  };

  const runCode = () => {
    const language = activeDocument.language;

    if (!["javascript", "python"].includes(language)) {
      setError("Execution is currently available for JavaScript and Python only.");
      return;
    }

    if (!activeDocument.code.trim()) {
      setError(`Write some ${language} code before running it.`);
      return;
    }

    stopExecution();

    const runId = `${Date.now()}-${Math.random()}`;
    runIdRef.current = runId;

    setOutput([]);
    setError("");
    setMessage("");
    setRunning(true);

    if (language === "python") {
      if (!pythonWorkerRef.current || !pythonReady) {
        setRunning(false);
        setError("Python is still loading. Please wait until it is ready.");
        return;
      }

      pythonWorkerRef.current.postMessage({
        type: "run",
        code: activeDocument.code,
        runId,
      });

      timeoutRef.current = window.setTimeout(() => {
        if (runIdRef.current !== runId) return;

        runIdRef.current = null;
        setRunning(false);

        setOutput((current) => [
          ...current,
          {
            type: "error",
            text: "Execution stopped: 20-second time limit exceeded.",
          },
        ]);

        pythonWorkerRef.current?.terminate();
        pythonWorkerRef.current = null;
        setPythonReady(false);
        setPythonStatus("Restarting Python runtime...");
        setPythonWorkerVersion((version) => version + 1);
      }, 20000);

      return;
    }

    if (!iframeRef.current) {
      setRunning(false);
      setError("JavaScript execution frame is unavailable.");
      return;
    }

    const safeCode = activeDocument.code.replace(
      /<\/script/gi,
      "<\\/script"
    );

    const source = `<!doctype html>
<html>
<head>
<meta charset="UTF-8">
<meta
  http-equiv="Content-Security-Policy"
  content="default-src 'none'; script-src 'unsafe-inline'; connect-src 'none'; img-src data:; style-src 'unsafe-inline'; form-action 'none';"
>
</head>
<body>
<script>
(() => {
  const runId = ${JSON.stringify(runId)};

  const send = (type, text = "") => {
    parent.postMessage({ runId, type, text }, "*");
  };

  const format = (value) => {
    if (typeof value === "string") return value;

    try {
      return JSON.stringify(value);
    } catch {
      return String(value);
    }
  };

  console.log = (...args) => {
    send("output", args.map(format).join(" "));
  };

  console.info = (...args) => {
    send("output", args.map(format).join(" "));
  };

  console.warn = (...args) => {
    send("output", "Warning: " + args.map(format).join(" "));
  };

  console.error = (...args) => {
    send("error", args.map(format).join(" "));
  };

  window.onerror = (message, file, line) => {
    send("error", String(message) + " (line " + line + ")");
  };

  (async () => {
    try {
      await (async () => {
        ${safeCode}
      })();

      send("done");
    } catch (err) {
      send("error", err?.stack || err?.message || String(err));
    }
  })();
})();
</script>
</body>
</html>`;

    iframeRef.current.srcdoc = source;

    timeoutRef.current = window.setTimeout(() => {
      if (runIdRef.current !== runId) return;

      stopExecution();

      setOutput((current) => [
        ...current,
        {
          type: "error",
          text: "Execution stopped: 8-second time limit exceeded.",
        },
      ]);
    }, 8000);
  };

  const clearOutput = () => {
    stopExecution();
    setOutput([]);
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
      const label =
        languages.find((item) => item.id === activeDocument.language)?.label ||
        "Other";

      await snippetAPI.create({
        title: activeDocument.name.trim().slice(0, 120) || "Untitled code",
        language: label,
        description: "Saved from the online code editor.",
        code: activeDocument.code,
      });

      setMessage("Saved to Code Snippets.");
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Could not save this as a snippet."
      );
    } finally {
      setSavingSnippet(false);
    }
  };

  if (!activeDocument) return null;

  const supportedLanguage = ["javascript", "python"].includes(
    activeDocument.language
  );

  const runDisabled =
    running ||
    !supportedLanguage ||
    (activeDocument.language === "python" && !pythonReady);

  return (
    <section className="code-editor-page">
      <header className="code-editor-heading">
        <div>
          <h2>Online Code Editor</h2>
          <p>Write code with syntax highlighting. Drafts save in this browser.</p>
        </div>

        <button className="editor-primary-button" onClick={addDocument}>
          <Plus size={17} /> New file
        </button>
      </header>

      {message && (
        <div className="editor-notice" role="status">
          {message}
        </div>
      )}

      {error && (
        <div className="editor-error" role="alert">
          {error}
        </div>
      )}

      <div className="editor-workspace">
        <div className="editor-toolbar">
          <div className="editor-file-name">
            <FileCode2 size={18} />

            <input
              aria-label="File name"
              value={activeDocument.name}
              maxLength={120}
              onChange={(event) =>
                updateActive({ name: event.target.value })
              }
            />
          </div>

          <label className="editor-language">
            <span>Language</span>

            <select
              value={activeDocument.language}
              onChange={(event) => changeLanguage(event.target.value)}
            >
              {languages.map((language) => (
                <option key={language.id} value={language.id}>
                  {language.label}
                </option>
              ))}
            </select>
          </label>

          <span className="editor-save-state">
            <Save size={15} /> {saveState}
          </span>

          <button
            className="editor-delete-button"
            onClick={removeDocument}
            aria-label="Close and delete this draft"
          >
            <Trash2 size={17} />
          </button>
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

        <div className="editor-run-toolbar">
          <button
            className="editor-run-button"
            onClick={runCode}
            disabled={runDisabled}
          >
            <Play size={16} />
            {running
              ? "Running..."
              : activeDocument.language === "python" && !pythonReady
                ? "Loading Python..."
                : "Run Code"}
          </button>

          {activeDocument.language === "python" && (
            <span className="editor-run-hint">
              {pythonStatus}
            </span>
          )}

          {!supportedLanguage && (
            <span className="editor-run-hint">
              Execution is currently available for JavaScript and Python only.
            </span>
          )}
        </div>

        <div className="editor-output-panel">
          <div className="editor-output-heading">
            <div>
              <Terminal size={17} />
              <strong>Output Console</strong>
            </div>

            <button onClick={clearOutput}>
              <Eraser size={15} /> Clear Output
            </button>
          </div>

          <div className="editor-output-content" aria-live="polite">
            {output.length === 0 ? (
              <span className="editor-output-empty">
                Run your JavaScript or Python code to see the output here.
              </span>
            ) : (
              output.map((item, index) => (
                <div
                  key={index}
                  className={`editor-output-line ${item.type}`}
                >
                  {item.type === "success" && <CheckCircle2 size={14} />}
                  {item.type === "error" && <AlertCircle size={14} />}
                  <pre>{formatOutput(item.text)}</pre>
                </div>
              ))
            )}

            {running && (
              <div className="editor-output-running">
                Code is running...
              </div>
            )}
          </div>
        </div>

        <iframe
          ref={iframeRef}
          title="Isolated JavaScript execution"
          sandbox="allow-scripts"
          className="editor-execution-frame"
        />

        <div className="editor-footer">
          <div className="editor-tabs" aria-label="Open draft files">
            {documents.map((document) => (
              <button
                key={document.id}
                className={document.id === activeId ? "active" : ""}
                onClick={() => {
                  stopExecution();
                  setActiveId(document.id);
                  setMessage("");
                  setError("");
                  setOutput([]);
                }}
              >
                <FileCode2 size={14} />
                {document.name || "untitled"}
              </button>
            ))}
          </div>

          <button
            className="editor-primary-button"
            onClick={saveAsSnippet}
            disabled={savingSnippet}
          >
            {savingSnippet ? "Saving..." : "Save as snippet"}
          </button>
        </div>
      </div>

      <p className="editor-storage-note">
        Drafts are stored only in this browser. Use "Save as snippet" to save
        code to your account.
      </p>
    </section>
  );
}

export default CodeEditor;
