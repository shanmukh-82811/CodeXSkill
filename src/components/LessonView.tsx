import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Circle,
  Code2,
  Copy,
  HelpCircle,
  Lightbulb,
  Menu,
  Moon,
  Sun,
  X,
} from 'lucide-react';
import type { CourseId, CourseMeta, LessonData, UserProgress } from '../types';
import { getAdjacentLessons, getCourseProgress } from '../utils/learningLogic';
import { TryItEditor } from './TryItEditor';
import { QuizPanel } from './QuizPanel';

interface LessonViewProps {
  courses: CourseMeta[];
  course: CourseMeta;
  courseLessons: LessonData[];
  allLessons: LessonData[];
  lesson: LessonData;
  activeTab: 'learn' | 'try' | 'quiz';
  progress: UserProgress;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onChangeTab: (tab: 'learn' | 'try' | 'quiz') => void;
  onNavigateHome: () => void;
  onSelectCourse: (courseId: CourseId) => void;
  onSelectLesson: (courseId: CourseId, lessonId: string, tab?: 'learn' | 'try' | 'quiz') => void;
  onToggleComplete: (lessonId: string) => void;
  onCompleteQuiz: (lessonId: string, score: number, total: number) => void;
  onEditorCodeChange: (code: string) => void;
  onEditorOutputChange: (output: string) => void;
  onAskAiPrompt: (prompt: string) => void;
}

export function LessonView({
  courses,
  course,
  courseLessons,
  allLessons,
  lesson,
  activeTab,
  progress,
  theme,
  onToggleTheme,
  onChangeTab,
  onNavigateHome,
  onSelectCourse,
  onSelectLesson,
  onToggleComplete,
  onCompleteQuiz,
  onEditorCodeChange,
  onEditorOutputChange,
  onAskAiPrompt,
}: LessonViewProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [copiedExample, setCopiedExample] = useState(false);
  const [revealedHints, setRevealedHints] = useState<Record<string, boolean>>({});
  const [revealedAnswers, setRevealedAnswers] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setRevealedHints({});
    setRevealedAnswers({});
    setSidebarOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [lesson.id]);

  const stats = getCourseProgress(allLessons, progress, course.id);
  const isCompleted = progress.completedLessonIds.includes(lesson.id);
  const { previous, next } = getAdjacentLessons(allLessons, lesson.id);

  const handleCopyExample = async () => {
    try {
      await navigator.clipboard.writeText(lesson.codeExample.code);
      setCopiedExample(true);
      setTimeout(() => setCopiedExample(false), 1600);
    } catch {
      // Ignore clipboard failures
    }
  };

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="border-b border-slate-200 p-4 dark:border-slate-800">
        <label htmlFor="sidebar-course-select" className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Course
        </label>
        <select
          id="sidebar-course-select"
          value={course.id}
          onChange={(e) => onSelectCourse(e.target.value as CourseId)}
          className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
        >
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </select>

        <div className="mt-4">
          <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
            <span>Course Progress</span>
            <span className="font-mono tabular-nums">
              {stats.completed}/{stats.total} ({stats.percent}%)
            </span>
          </div>
          <div
            role="progressbar"
            aria-valuenow={stats.percent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`${course.title} progress`}
            className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"
          >
            <div
              className="h-full rounded-full bg-teal-600 transition-all duration-300 dark:bg-teal-400"
              style={{ width: `${stats.percent}%` }}
            />
          </div>
        </div>
      </div>

      <nav aria-label={`${course.title} lessons`} className="flex-1 overflow-y-auto p-3">
        <p className="px-2 pb-2 text-xs font-medium text-slate-500 dark:text-slate-400">
          Topics
        </p>
        <ul className="space-y-1">
          {courseLessons.map((item) => {
            const active = item.id === lesson.id;
            const done = progress.completedLessonIds.includes(item.id);
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => onSelectLesson(course.id, item.id, activeTab)}
                  aria-current={active ? 'page' : undefined}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors ${
                    active
                      ? 'bg-teal-50 font-semibold text-teal-800 dark:bg-teal-950/60 dark:text-teal-200'
                      : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/80'
                  }`}
                >
                  {done ? (
                    <CheckCircle2
                      className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                      aria-label="Completed"
                    />
                  ) : (
                    <Circle className="h-4 w-4 shrink-0 text-slate-400 dark:text-slate-600" />
                  )}
                  <span className="truncate">
                    {item.order}. {item.shortTitle}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="border-t border-slate-200 p-4 dark:border-slate-800">
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          {theme === 'dark' ? (
            <>
              <Sun className="h-3.5 w-3.5" />
              <span>Light Mode</span>
            </>
          ) : (
            <>
              <Moon className="h-3.5 w-3.5" />
              <span>Dark Mode</span>
            </>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <div className="mx-auto flex max-w-7xl flex-1 gap-0 lg:gap-8">
      {/* Desktop Left Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-slate-50/70 lg:block dark:border-slate-800 dark:bg-[#0F172A]/60">
        <div className="sticky top-16 h-[calc(100vh-4rem)]">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <button
            type="button"
            aria-label="Close topic menu"
            className="fixed inset-0 bg-slate-950/50"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 h-full w-72 max-w-[85vw] border-r border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-[#0F172A]">
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800">
              <span className="font-display text-sm font-bold text-slate-900 dark:text-white">
                {course.title} Topics
              </span>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close topic sidebar"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="h-[calc(100%-3.25rem)]">{sidebarContent}</div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="min-w-0 flex-1 px-4 py-8 sm:px-6 lg:px-2 lg:pr-8 lg:py-10">
        {/* Top breadcrumb + mobile drawer trigger */}
        <div
          className={`flex flex-wrap items-center justify-between gap-3 ${
            activeTab === 'try' ? '' : 'max-w-3xl'
          }`}
        >
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open course topics"
              className="mr-1 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 lg:hidden dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <Menu className="h-3.5 w-3.5" />
              <span>Topics</span>
            </button>
            <button
              type="button"
              onClick={onNavigateHome}
              className="hover:text-teal-700 dark:hover:text-teal-300"
            >
              Home
            </button>
            <span aria-hidden="true">/</span>
            <span>{course.title}</span>
            <span aria-hidden="true">/</span>
            <span className="tabular-nums">
              Lesson {lesson.order} of {courseLessons.length}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onToggleComplete(lesson.id)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              isCompleted
                ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200'
                : 'border-slate-300 bg-white text-slate-700 hover:border-teal-600 hover:text-teal-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-teal-400'
            }`}
          >
            {isCompleted ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Completed</span>
              </>
            ) : (
              <>
                <Circle className="h-3.5 w-3.5" />
                <span>Mark complete</span>
              </>
            )}
          </button>
        </div>

        {/* Title & summary */}
        <div className="mt-5">
          <h1 className="font-display text-balance text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
            {lesson.title}
          </h1>
          <p className="mt-2.5 max-w-2xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
            {lesson.summary}
          </p>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            {course.level} · {lesson.duration} · {course.runnerLabel}
          </p>
        </div>

        {/* Mode Tabs: Lesson | Try it Yourself | Quiz */}
        <div
          role="tablist"
          aria-label="Lesson sections"
          className="mt-7 inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-lg bg-slate-100 p-1 dark:bg-slate-800/80"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'learn'}
            onClick={() => onChangeTab('learn')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'learn'
                ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-950 dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>Lesson</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'try'}
            onClick={() => onChangeTab('try')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'try'
                ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-950 dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            <Code2 className="h-3.5 w-3.5" />
            <span>Try it Yourself</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'quiz'}
            onClick={() => onChangeTab('quiz')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'quiz'
                ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-950 dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span className="tabular-nums">Quiz ({lesson.quiz.length})</span>
          </button>
        </div>

        {/* Active tab content */}
        <div className="mt-8 pb-12">
          {activeTab === 'learn' && (
            <div className="space-y-10">
              {/* Simple explanation */}
              <section className="max-w-3xl space-y-4">
                <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                  Simple Explanation
                </h2>
                {lesson.explanation.map((para, i) => (
                  <p
                    key={i}
                    className="text-[15px] leading-[1.7] text-slate-700 dark:text-slate-300"
                  >
                    {para}
                  </p>
                ))}

                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  {lesson.keyPoints.map((kp) => (
                    <div
                      key={kp.term}
                      className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#111827]"
                    >
                      <p className="font-mono text-sm font-semibold text-teal-700 dark:text-teal-300">
                        {kp.term}
                      </p>
                      <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                        {kp.detail}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              {/* Real-life analogy */}
              <section className="max-w-3xl rounded-xl border border-teal-200/80 bg-teal-50/70 p-6 dark:border-teal-900 dark:bg-teal-950/30">
                <div className="flex items-center gap-2 text-xs font-semibold text-teal-800 dark:text-teal-300">
                  <Lightbulb className="h-4 w-4" />
                  <span>Real-Life Analogy</span>
                </div>
                <h3 className="mt-2 font-display text-lg font-bold text-slate-900 dark:text-white">
                  {lesson.analogy.title}
                </h3>
                <p className="mt-2 text-[15px] leading-[1.65] text-slate-700 dark:text-slate-300">
                  {lesson.analogy.story}
                </p>
              </section>

              {/* Commented code example */}
              <section className="max-w-3xl">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                    Code Example
                  </h2>
                  <button
                    type="button"
                    onClick={() => onChangeTab('try')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-teal-800 whitespace-nowrap dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
                  >
                    <Code2 className="h-3.5 w-3.5" />
                    <span>Try it Yourself</span>
                  </button>
                </div>

                <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
                  <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900 px-4 py-2.5 text-xs text-slate-300">
                    <span className="font-mono">{lesson.codeExample.filename}</span>
                    <button
                      type="button"
                      onClick={handleCopyExample}
                      aria-label="Copy example code"
                      className="inline-flex items-center gap-1.5 rounded px-2 py-1 text-xs text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
                    >
                      {copiedExample ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                  <pre className="overflow-x-auto bg-slate-950 p-4 font-mono text-[13px] leading-6 text-slate-100">
                    <code>{lesson.codeExample.code}</code>
                  </pre>
                </div>

                {/* Line-by-line notes */}
                <div className="mt-4 space-y-2">
                  {lesson.codeExample.lineNotes.map((note) => (
                    <div
                      key={note.lines}
                      className="flex flex-col gap-1 border-b border-slate-200/80 py-2 text-sm sm:flex-row sm:gap-4 dark:border-slate-800"
                    >
                      <span className="w-24 shrink-0 font-mono text-xs font-medium text-teal-700 tabular-nums dark:text-teal-300">
                        {note.lines}
                      </span>
                      <span className="text-slate-700 dark:text-slate-300">{note.note}</span>
                    </div>
                  ))}
                </div>
              </section>

              {/* Expected output */}
              <section className="max-w-3xl">
                <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                  Expected Output
                </h2>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                  {lesson.expectedOutput.description}
                </p>

                <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827]">
                  {lesson.expectedOutput.sampleHtml ? (
                    <iframe
                      title={`${lesson.title} expected output preview`}
                      sandbox=""
                      srcDoc={`<!doctype html><html><body style="margin:0;padding:20px;background:#ffffff;">${lesson.expectedOutput.sampleHtml}</body></html>`}
                      className="h-44 w-full bg-white"
                    />
                  ) : (
                    <pre className="overflow-x-auto bg-[#0f172a] p-4 font-mono text-[13px] leading-6 text-emerald-200">
                      {lesson.expectedOutput.previewText}
                    </pre>
                  )}
                </div>
              </section>

              {/* Common mistakes */}
              <section className="max-w-3xl">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                  <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                    Common Mistakes
                  </h2>
                </div>
                <div className="mt-4 space-y-4">
                  {lesson.commonMistakes.map((mistake) => (
                    <div
                      key={mistake.title}
                      className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]"
                    >
                      <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                        {mistake.title}
                      </h3>
                      <div className="mt-3 grid gap-3 sm:grid-cols-2">
                        <div className="rounded-lg border border-red-200 bg-red-50/70 p-3 dark:border-red-900/70 dark:bg-red-950/30">
                          <p className="text-xs font-semibold text-red-700 dark:text-red-300">
                            Avoid
                          </p>
                          <pre className="mt-1.5 overflow-x-auto font-mono text-xs leading-5 text-red-950 dark:text-red-100">
                            {mistake.wrong}
                          </pre>
                        </div>
                        <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 dark:border-emerald-900/70 dark:bg-emerald-950/30">
                          <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                            Write instead
                          </p>
                          <pre className="mt-1.5 overflow-x-auto font-mono text-xs leading-5 text-emerald-950 dark:text-emerald-100">
                            {mistake.right}
                          </pre>
                        </div>
                      </div>
                      <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                        {mistake.why}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              {/* 3 Practice Questions (hint first, answer on request) */}
              <section className="max-w-3xl">
                <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                  Practice Questions
                </h2>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                  Try solving each question on your own first. Use the hint before revealing the answer.
                </p>
                <div className="mt-4 space-y-4">
                  {lesson.practiceQuestions.map((pq, idx) => {
                    const hintOpen = Boolean(revealedHints[pq.id]);
                    const answerOpen = Boolean(revealedAnswers[pq.id]);

                    return (
                      <div
                        key={pq.id}
                        className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]"
                      >
                        <p className="text-xs font-medium text-teal-700 dark:text-teal-300">
                          Practice {idx + 1} of {lesson.practiceQuestions.length}
                        </p>
                        <p className="mt-1.5 text-[15px] font-medium text-slate-900 dark:text-white">
                          {pq.prompt}
                        </p>

                        <div className="mt-4 flex flex-wrap items-center gap-2.5">
                          <button
                            type="button"
                            onClick={() =>
                              setRevealedHints((prev) => ({
                                ...prev,
                                [pq.id]: !prev[pq.id],
                              }))
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                          >
                            <Lightbulb className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                            <span>{hintOpen ? 'Hide hint' : 'Show hint'}</span>
                          </button>

                          {hintOpen && (
                            <button
                              type="button"
                              onClick={() =>
                                setRevealedAnswers((prev) => ({
                                  ...prev,
                                  [pq.id]: !prev[pq.id],
                                }))
                              }
                              className="inline-flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-medium text-teal-800 transition-colors hover:bg-teal-100 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-200"
                            >
                              <span>{answerOpen ? 'Hide full answer' : 'Show full answer'}</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() =>
                              onAskAiPrompt(
                                `Give me a hint for practice question ${idx + 1}: "${pq.prompt}"`
                              )
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-teal-700 transition-colors hover:bg-teal-50 dark:text-teal-300 dark:hover:bg-teal-950/40"
                          >
                            <HelpCircle className="h-3.5 w-3.5" />
                            <span>Ask AI tutor</span>
                          </button>
                        </div>

                        {hintOpen && (
                          <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50/70 p-3 text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-100">
                            <span className="font-semibold">Hint: </span>
                            {pq.hint}
                          </div>
                        )}

                        {answerOpen && (
                          <div className="mt-2.5 rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 text-sm text-emerald-950 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-100">
                            <span className="font-semibold">Answer: </span>
                            <span className="font-mono text-[13px]">{pq.answer}</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* CTA banner to move into Editor / Quiz */}
              <div className="flex max-w-3xl flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]">
                <div>
                  <p className="font-display text-base font-bold text-slate-900 dark:text-white">
                    Ready to test what you just read?
                  </p>
                  <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
                    Experiment with the code live or take the 5-question checkup.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onChangeTab('try')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    <Code2 className="h-3.5 w-3.5" />
                    <span>Open Editor</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeTab('quiz')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
                  >
                    <span>Take Quiz</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'try' && (
            <TryItEditor
              course={course}
              initialCode={lesson.starterCode}
              sampleOutputText={lesson.expectedOutput.previewText}
              filename={lesson.codeExample.filename}
              onCodeChange={onEditorCodeChange}
              onOutputChange={onEditorOutputChange}
              onAskAiError={(code, output) => {
                onEditorCodeChange(code);
                if (output) onEditorOutputChange(output);
                onAskAiPrompt(
                  'Please inspect the code in my editor and find any error or suggest one simple improvement.'
                );
              }}
            />
          )}

          {activeTab === 'quiz' && (
            <div className="max-w-3xl">
              <QuizPanel
                lessonId={lesson.id}
                lessonTitle={lesson.shortTitle}
                questions={lesson.quiz}
                savedScore={progress.quizScores[lesson.id]}
                onCompleteQuiz={(score, total) => onCompleteQuiz(lesson.id, score, total)}
                onMarkLessonComplete={() => {
                  if (!isCompleted) onToggleComplete(lesson.id);
                }}
                isLessonCompleted={isCompleted}
              />
            </div>
          )}
        </div>

        {/* Previous / Next Navigation */}
        <div className="max-w-3xl border-t border-slate-200 pt-6 dark:border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-4">
            {previous ? (
              <button
                type="button"
                onClick={() => onSelectLesson(previous.courseId, previous.id, 'learn')}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 transition-colors hover:border-teal-600 hover:text-teal-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-teal-400"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Previous: {previous.shortTitle}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onNavigateHome}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:text-white"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>All Courses</span>
              </button>
            )}

            {next ? (
              <button
                type="button"
                onClick={() => onSelectLesson(next.courseId, next.id, 'learn')}
                className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-800 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
              >
                <span>Next: {next.shortTitle}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onToggleComplete(lesson.id)}
                className="inline-flex items-center gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>{isCompleted ? 'Course lesson finished' : 'Finish & mark complete'}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
