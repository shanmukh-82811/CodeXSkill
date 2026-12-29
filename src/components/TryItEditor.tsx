import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  HelpCircle,
  Info,
  Loader2,
  Play,
  RotateCcw,
} from 'lucide-react';
import type { CourseId, CourseMeta } from '../types';
import { buildSandboxSrcDoc } from '../utils/learningLogic';
import { runPythonCode } from '../utils/pyodideRunner';

interface TryItEditorProps {
  course: CourseMeta;
  initialCode: string;
  sampleOutputText?: string;
  filename?: string;
  allowLanguageSwitch?: boolean;
  courses?: CourseMeta[];
  onSwitchLanguage?: (courseId: CourseId) => void;
  onCodeChange?: (code: string) => void;
  onOutputChange?: (output: string) => void;
  onAskAiError?: (code: string, output: string) => void;
}

export function TryItEditor({
  course,
  initialCode,
  sampleOutputText,
  filename,
  allowLanguageSwitch = false,
  courses = [],
  onSwitchLanguage,
  onCodeChange,
  onOutputChange,
  onAskAiError,
}: TryItEditorProps) {
  const [code, setCode] = useState(initialCode);
  const [srcDoc, setSrcDoc] = useState(() =>
    course.runnerMode === 'iframe' ? buildSandboxSrcDoc(initialCode, course.id) : ''
  );
  const [runCount, setRunCount] = useState(0);
  const [pythonOutput, setPythonOutput] = useState('');
  const [pythonError, setPythonError] = useState('');
  const [pythonLoading, setPythonLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const gutterRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setCode(initialCode);
    setPythonOutput('');
    setPythonError('');
    if (course.runnerMode === 'iframe') {
      const doc = buildSandboxSrcDoc(initialCode, course.id);
      setSrcDoc(doc);
      onOutputChange?.(
        course.id === 'javascript' ? 'Ready to run JavaScript console output.' : 'Live HTML/CSS preview rendered.'
      );
    } else if (course.runnerMode === 'static') {
      onOutputChange?.(sampleOutputText ?? '');
    } else {
      onOutputChange?.('Click Run to execute Python in your browser.');
    }
    onCodeChange?.(initialCode);
  }, [initialCode, course.id, course.runnerMode, sampleOutputText]);

  const handleCodeUpdate = (next: string) => {
    setCode(next);
    onCodeChange?.(next);
  };

  const handleRun = async () => {
    if (course.runnerMode === 'static') return;

    if (course.runnerMode === 'iframe') {
      setSrcDoc(buildSandboxSrcDoc(code, course.id));
      setRunCount((c) => c + 1);
      onOutputChange?.(
        course.id === 'javascript'
          ? 'JavaScript executed inside sandboxed preview.'
          : 'HTML/CSS preview updated.'
      );
      return;
    }

    // Pyodide Python execution
    setPythonLoading(true);
    setPythonError('');
    setPythonOutput('');
    const result = await runPythonCode(code);
    setPythonLoading(false);

    if (result.error) {
      setPythonError(result.error);
      setPythonOutput(result.output);
      onOutputChange?.(`${result.output ? `${result.output}\n` : ''}Error: ${result.error}`);
    } else {
      setPythonOutput(result.output);
      onOutputChange?.(result.output);
    }
  };

  const handleReset = () => {
    handleCodeUpdate(initialCode);
    setPythonOutput('');
    setPythonError('');
    if (course.runnerMode === 'iframe') {
      setSrcDoc(buildSandboxSrcDoc(initialCode, course.id));
      setRunCount((c) => c + 1);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard may be restricted in some environments
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      handleRun();
      return;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const next = `${code.slice(0, start)}  ${code.slice(end)}`;
      handleCodeUpdate(next);
      requestAnimationFrame(() => {
        target.selectionStart = target.selectionEnd = start + 2;
      });
    }
  };

  const lineCount = Math.max(1, code.split('\n').length);
  const currentOutputSummary =
    course.runnerMode === 'static'
      ? sampleOutputText ?? ''
      : course.runnerMode === 'pyodide'
      ? pythonError
        ? `${pythonOutput}\n${pythonError}`.trim()
        : pythonOutput
      : '';

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827]">
      {/* Editor toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-3">
          {allowLanguageSwitch && courses.length > 0 && onSwitchLanguage ? (
            <div className="flex items-center gap-2">
              <label htmlFor="editor-lang-select" className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Language
              </label>
              <select
                id="editor-lang-select"
                value={course.id}
                onChange={(e) => onSwitchLanguage(e.target.value as CourseId)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <span className="font-mono text-xs font-medium text-slate-700 dark:text-slate-200">
              {filename ?? `example${course.fileExtension}`}
            </span>
          )}
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {course.runnerLabel}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {course.runnerMode !== 'static' && (
            <button
              type="button"
              onClick={handleRun}
              disabled={pythonLoading}
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-teal-800 disabled:opacity-60 whitespace-nowrap shrink-0 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
            >
              {pythonLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Play className="h-3.5 w-3.5" />
              )}
              <span>{pythonLoading ? 'Running...' : 'Run'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
          <button
            type="button"
            onClick={handleCopy}
            aria-label="Copy code"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
          {onAskAiError && (
            <button
              type="button"
              onClick={() => onAskAiError(code, currentOutputSummary)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-medium text-teal-800 transition-colors hover:bg-teal-100 whitespace-nowrap shrink-0 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-200 dark:hover:bg-teal-900/60"
            >
              <HelpCircle className="h-3.5 w-3.5" />
              <span>Find my error</span>
            </button>
          )}
        </div>
      </div>

      {/* Split pane: Code left, Output right */}
      <div className="grid lg:grid-cols-2">
        {/* Left: Code editor */}
        <div className="flex flex-col border-b border-slate-200 lg:border-b-0 lg:border-r dark:border-slate-800">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2 text-xs text-slate-500 dark:border-slate-800/80 dark:text-slate-400">
            <span>Code Editor</span>
            <span>{course.runnerMode === 'static' ? 'Read & study (sample mode)' : 'Ctrl/Cmd + Enter to run'}</span>
          </div>
          <div className="relative flex h-[460px] bg-slate-950 text-slate-100">
            <div
              ref={gutterRef}
              aria-hidden="true"
              className="h-full select-none overflow-hidden border-r border-slate-800 bg-slate-900/80 px-3 py-4 text-right font-mono text-xs leading-6 text-slate-500 tabular-nums"
            >
              {Array.from({ length: lineCount }, (_, idx) => (
                <div key={idx}>{idx + 1}</div>
              ))}
            </div>
            <label htmlFor={`code-editor-${course.id}`} className="sr-only">
              {course.title} code editor
            </label>
            <textarea
              id={`code-editor-${course.id}`}
              value={code}
              onChange={(e) => handleCodeUpdate(e.target.value)}
              onKeyDown={handleKeyDown}
              onScroll={(e) => {
                if (gutterRef.current) {
                  gutterRef.current.scrollTop = e.currentTarget.scrollTop;
                }
              }}
              wrap="off"
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              className="code-editor-font h-full w-full flex-1 resize-none overflow-auto whitespace-pre bg-transparent p-4 text-[13px] leading-6 text-slate-100 focus:outline-none"
            />
          </div>
        </div>

        {/* Right: Output pane */}
        <div className="flex flex-col">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2 text-xs text-slate-500 dark:border-slate-800/80 dark:text-slate-400">
            <span>{course.runnerMode === 'static' ? 'Sample Output (Read-Only)' : 'Output'}</span>
            {course.runnerMode === 'iframe' && (
              <span>Sandboxed iframe</span>
            )}
            {course.runnerMode === 'pyodide' && (
              <span>In-browser Python</span>
            )}
          </div>

          {course.runnerMode === 'iframe' && (
            <iframe
              key={`${course.id}-${runCount}`}
              title={`${course.title} live code output`}
              sandbox="allow-scripts"
              srcDoc={srcDoc}
              className="h-[460px] w-full bg-white"
            />
          )}

          {course.runnerMode === 'pyodide' && (
            <div className="flex h-[460px] flex-col overflow-auto bg-[#0f172a] p-4 font-mono text-[13px] leading-6 text-slate-100">
              {pythonLoading ? (
                <div className="flex items-center gap-2 text-teal-300">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Loading Python runtime in your browser... (first run takes a few seconds)</span>
                </div>
              ) : pythonError ? (
                <div className="space-y-3">
                  {pythonOutput && (
                    <pre className="whitespace-pre-wrap text-slate-200">{pythonOutput}</pre>
                  )}
                  <div className="rounded-lg border border-red-800/70 bg-red-950/60 p-3 text-red-200">
                    <p className="text-xs font-semibold">Error output</p>
                    <pre className="mt-1 whitespace-pre-wrap text-xs">{pythonError}</pre>
                  </div>
                </div>
              ) : pythonOutput ? (
                <pre className="whitespace-pre-wrap text-emerald-200">{pythonOutput}</pre>
              ) : (
                <div className="space-y-2 text-slate-400">
                  <p>Click <strong className="text-slate-200">Run</strong> to execute your Python code directly in your browser using Pyodide.</p>
                  {sampleOutputText && (
                    <div className="mt-4 rounded-lg border border-slate-800 bg-slate-900/70 p-3">
                      <p className="text-xs text-slate-400">Expected sample output:</p>
                      <pre className="mt-1 whitespace-pre-wrap text-xs text-slate-200">
                        {sampleOutputText}
                      </pre>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {course.runnerMode === 'static' && (
            <div className="flex min-h-[340px] flex-1 flex-col justify-between bg-[#0f172a] p-4 text-slate-100">
              <div>
                <p className="text-xs text-slate-400">Verified compiled output:</p>
                <pre className="mt-2 whitespace-pre-wrap font-mono text-[13px] leading-6 text-emerald-200">
                  {sampleOutputText || 'No sample output provided for this snippet.'}
                </pre>
              </div>
              <div className="mt-6 flex items-start gap-2.5 rounded-lg border border-slate-700 bg-slate-900 p-3 text-xs leading-relaxed text-slate-300">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-teal-400" />
                <p>
                  C is a compiled language, so CodeXSkill displays the code alongside its verified sample output rather than compiling arbitrary edits in the browser. You can still edit notes here or ask the AI assistant to check your C syntax.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
