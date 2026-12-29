
import { loadPyodide } from "pyodide";

let pyodidePromise = null;

function initializePython() {
  if (!pyodidePromise) {
    pyodidePromise = loadPyodide()
      .then((runtime) => {
        self.postMessage({ type: "ready" });
        return runtime;
      })
      .catch((error) => {
        pyodidePromise = null;

        self.postMessage({
          type: "initialization-error",
          message: error.message || "Could not initialize Python.",
        });

        throw error;
      });
  }

  return pyodidePromise;
}

self.onmessage = async (event) => {
  const { type, code, runId } = event.data || {};

  if (type !== "run") return;

  try {
    const pyodide = await initializePython();

    pyodide.setStdout({
      batched: (output) => {
        self.postMessage({ type: "output", output, runId });
      },
    });

    pyodide.setStderr({
      batched: (output) => {
        self.postMessage({ type: "error", output, runId });
      },
    });

    const result = await pyodide.runPythonAsync(code);

    if (result !== undefined && result !== null) {
      const output = String(result);

      self.postMessage({
        type: "result",
        output,
        runId,
      });

      result.destroy?.();
    }

    self.postMessage({ type: "completed", runId });
  } catch (error) {
    self.postMessage({
      type: "execution-error",
      output: error.message || String(error),
      runId,
    });
  }
};

initializePython().catch(() => {});
