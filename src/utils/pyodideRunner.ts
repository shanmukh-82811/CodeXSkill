interface PyodideInstance {
  runPythonAsync: (code: string) => Promise<unknown>;
  setStdout: (options: { batched: (line: string) => void }) => void;
  setStderr: (options: { batched: (line: string) => void }) => void;
}

declare global {
  interface Window {
    loadPyodide?: (config: { indexURL: string }) => Promise<PyodideInstance>;
  }
}

const PYODIDE_INDEX_URL = 'https://cdn.jsdelivr.net/pyodide/v0.27.5/full/';
let pyodidePromise: Promise<PyodideInstance> | null = null;

function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing) {
      if (window.loadPyodide) {
        resolve();
        return;
      }
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('Pyodide script failed to load.')), { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Unable to load the Python runtime from CDN. Check your internet connection and try again.'));
    document.head.appendChild(script);
  });
}

export async function runPythonCode(code: string): Promise<{ output: string; error?: string }> {
  try {
    if (!pyodidePromise) {
      pyodidePromise = (async () => {
        await loadScript(`${PYODIDE_INDEX_URL}pyodide.js`);
        if (!window.loadPyodide) {
          throw new Error('Python runtime did not initialize properly.');
        }
        return window.loadPyodide({ indexURL: PYODIDE_INDEX_URL });
      })().catch((err) => {
        pyodidePromise = null;
        throw err;
      });
    }

    const pyodide = await pyodidePromise;
    const stdoutLines: string[] = [];
    const stderrLines: string[] = [];

    pyodide.setStdout({
      batched: (line: string) => stdoutLines.push(line),
    });
    pyodide.setStderr({
      batched: (line: string) => stderrLines.push(line),
    });

    await pyodide.runPythonAsync(code);

    const output = stdoutLines.join('\n').trim();
    const errText = stderrLines.join('\n').trim();

    if (errText) {
      return { output, error: errText };
    }
    return {
      output: output || 'Program finished with no printed output. Use print(...) to show text.',
    };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Something went wrong while running Python.';
    return { output: '', error: message };
  }
}
