import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Code2,
  Moon,
  Search,
  Sun,
  X,
} from 'lucide-react';
import type { CourseId, CourseMeta, LessonData, UserProgress } from '../types';
import { getCourseProgress, searchCurriculum } from '../utils/learningLogic';

interface HomeViewProps {
  courses: CourseMeta[];
  lessons: LessonData[];
  progress: UserProgress;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onStartLearning: () => void;
  onSelectCourse: (courseId: CourseId) => void;
  onOpenLesson: (courseId: CourseId, lessonId: string) => void;
  onOpenEditor: () => void;
}

const HERO_IMAGE = '/src/assets/images/hero_coding_desk_1798555878637.jpg';

export function HomeView({
  courses,
  lessons,
  progress,
  theme,
  onToggleTheme,
  onStartLearning,
  onSelectCourse,
  onOpenLesson,
  onOpenEditor,
}: HomeViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [failedCourseImages, setFailedCourseImages] = useState<Record<string, boolean>>({});

  const overallProgress = useMemo(
    () => getCourseProgress(lessons, progress),
    [lessons, progress]
  );

  const searchResults = useMemo(
    () => searchCurriculum(courses, lessons, searchQuery),
    [courses, lessons, searchQuery]
  );

  const lastVisitedLesson = useMemo(
    () =>
      progress.lastVisitedLessonId
        ? lessons.find((l) => l.id === progress.lastVisitedLessonId)
        : undefined,
    [lessons, progress.lastVisitedLessonId]
  );

  return (
    <div className="pb-16">
      {/* Hero section */}
      <section className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0F172A]/60">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="grid items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left column */}
            <div className="flex flex-col justify-center lg:col-span-7">
              <p className="mb-4 text-sm font-medium text-teal-700 dark:text-teal-300">
                Beginner coding studio · HTML, CSS, JavaScript, Python &amp; C
              </p>

              <h1 className="font-display text-balance text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl lg:text-[3.5rem] lg:leading-[1.08] dark:text-white">
                Learn coding one clear step at a time.
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
                Read plain-English lessons with real-life analogies, edit live code right in your browser, test yourself with quick quizzes, and ask the built-in tutor whenever you get stuck.
              </p>

              {/* Search bar */}
              <div className="relative mt-8 max-w-xl">
                <label htmlFor="curriculum-search" className="sr-only">
                  Search lessons and topics
                </label>
                <div className="flex items-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 shadow-sm transition-colors focus-within:border-teal-600 focus-within:ring-2 focus-within:ring-teal-600/20 dark:border-slate-700 dark:bg-slate-900 dark:focus-within:border-teal-400">
                  <Search className="h-4 w-4 shrink-0 text-slate-400" />
                  <input
                    id="curriculum-search"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search HTML, headings, variables, Python, C..."
                    className="w-full bg-transparent px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-slate-100 dark:placeholder:text-slate-500"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search"
                      className="rounded p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>

                {/* Live search results dropdown */}
                {searchQuery.trim().length > 0 && (
                  <div
                    role="region"
                    aria-label="Search results"
                    className="mt-2 rounded-xl border border-slate-200 bg-white p-2 shadow-lg dark:border-slate-700 dark:bg-slate-900"
                  >
                    {searchResults.length === 0 ? (
                      <p className="px-3 py-4 text-sm text-slate-500 dark:text-slate-400">
                        No lessons matched &ldquo;{searchQuery.trim()}&rdquo;. Try searching for HTML, CSS, variables, Python, or C.
                      </p>
                    ) : (
                      <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                        {searchResults.map(({ course, lesson, matchReason }) => (
                          <li key={lesson.id}>
                            <button
                              type="button"
                              onClick={() => {
                                setSearchQuery('');
                                onOpenLesson(course.id, lesson.id);
                              }}
                              className="flex w-full items-center justify-between gap-4 rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800"
                            >
                              <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                                  {lesson.title}
                                </p>
                                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                                  {course.title} · {matchReason} · {lesson.duration}
                                </p>
                              </div>
                              <ArrowRight className="h-4 w-4 shrink-0 text-teal-600 dark:text-teal-400" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>

              {/* Hero CTAs */}
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onStartLearning}
                  className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 whitespace-nowrap shrink-0 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400 dark:focus-visible:ring-offset-[#0F172A]"
                >
                  <span>Start Learning</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={onOpenEditor}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
                >
                  <Code2 className="h-4 w-4 text-teal-700 dark:text-teal-300" />
                  <span>Try It Editor</span>
                </button>
                <button
                  type="button"
                  onClick={onToggleTheme}
                  aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                  className="inline-flex h-[42px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  {theme === 'dark' ? (
                    <>
                      <Sun className="h-4 w-4" />
                      <span>Light</span>
                    </>
                  ) : (
                    <>
                      <Moon className="h-4 w-4" />
                      <span>Dark</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Right column visual */}
            <div className="lg:col-span-5">
              <div className="relative h-64 overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 sm:h-80 lg:h-full lg:min-h-[380px] dark:border-slate-800 dark:bg-slate-800">
                {heroImgFailed ? (
                  <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-100 via-teal-50 to-slate-200 p-8 text-center dark:from-slate-800 dark:via-slate-900 dark:to-teal-950">
                    <BookOpen className="h-10 w-10 text-teal-700 dark:text-teal-300" />
                    <p className="mt-3 font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                      Read · Run · Quiz · Ask
                    </p>
                  </div>
                ) : (
                  <img
                    src={HERO_IMAGE}
                    alt="Clean beginner coding desk with open laptop, notebook, and natural morning light"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="h-full w-full object-cover"
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Progress summary strip */}
      <section className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-5 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-[#111827]">
          <div className="flex-1">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Your Learning Progress
              </h2>
              <p className="font-mono text-xs tabular-nums text-slate-600 dark:text-slate-400">
                {overallProgress.completed} of {overallProgress.total} lessons completed ({overallProgress.percent}%)
              </p>
            </div>
            <div
              role="progressbar"
              aria-valuenow={overallProgress.percent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Overall course progress"
              className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
            >
              <div
                className="h-full rounded-full bg-teal-600 transition-all duration-300 dark:bg-teal-400"
                style={{ width: `${overallProgress.percent}%` }}
              />
            </div>
          </div>

          {lastVisitedLesson && (
            <button
              type="button"
              onClick={() => onOpenLesson(lastVisitedLesson.courseId, lastVisitedLesson.id)}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-800 transition-colors hover:border-teal-600 hover:text-teal-700 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-teal-400 dark:hover:text-teal-300"
            >
              <span>Resume: {lastVisitedLesson.shortTitle}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </section>

      {/* Courses grid */}
      <section
        id="courses"
        className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8"
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              Choose a Course
            </h2>
            <p className="mt-1 text-sm text-slate-600 sm:text-base dark:text-slate-400">
              Start with HTML if you are brand new, or jump directly into any language below.
            </p>
          </div>
        </div>

        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((course) => {
            const stats = getCourseProgress(lessons, progress, course.id);
            const imgFailed = failedCourseImages[course.id];

            return (
              <article
                key={course.id}
                className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-shadow duration-200 hover:shadow-md dark:border-slate-800 dark:bg-[#111827]"
              >
                <div className="aspect-[4/3] w-full overflow-hidden border-b border-slate-100 bg-slate-100 dark:border-slate-800 dark:bg-slate-800">
                  {imgFailed ? (
                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-100 to-teal-50 dark:from-slate-800 dark:to-slate-900">
                      <span className="font-display text-2xl font-bold text-slate-700 dark:text-slate-200">
                        {course.shortTitle}
                      </span>
                    </div>
                  ) : (
                    <img
                      src={course.image}
                      alt={`${course.title} course illustration`}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedCourseImages((prev) => ({
                          ...prev,
                          [course.id]: true,
                        }))
                      }
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  )}
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    <span>{course.level}</span>
                    <span aria-hidden="true"> · </span>
                    <span className="tabular-nums">
                      {stats.total} {stats.total === 1 ? 'lesson' : 'lessons'}
                    </span>
                    <span aria-hidden="true"> · </span>
                    <span>{course.runnerLabel}</span>
                  </p>

                  <h3 className="mt-2 font-display text-xl font-bold text-slate-900 dark:text-white">
                    {course.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {course.description}
                  </p>

                  <div className="mt-auto pt-5">
                    <div className="mb-3 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                      <span>Progress</span>
                      <span className="font-mono tabular-nums">
                        {stats.completed}/{stats.total}
                      </span>
                    </div>
                    <div className="mb-4 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-teal-600 transition-all duration-300 dark:bg-teal-400"
                        style={{ width: `${stats.percent}%` }}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectCourse(course.id)}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-900 transition-colors hover:border-teal-700 hover:bg-teal-50 hover:text-teal-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-teal-400 dark:hover:bg-teal-950/50 dark:hover:text-teal-200"
                    >
                      <span>{stats.completed > 0 ? `Continue ${course.shortTitle}` : `Open ${course.shortTitle}`}</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}

          {/* 6th balanced card: Open Try It Sandbox */}
          <article className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-slate-50/80 transition-shadow duration-200 hover:shadow-md dark:border-slate-800 dark:bg-slate-900/70">
            <div className="flex aspect-[4/3] w-full flex-col justify-between border-b border-slate-200/80 bg-[#0f172a] p-5 font-mono text-xs text-slate-300 dark:border-slate-800">
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>playground.html</span>
                <span>5 languages</span>
              </div>
              <pre className="overflow-hidden leading-6 text-teal-300">
                <code>{`<h1>Hello, CodeXSkill!</h1>\n<p>Edit, run, and learn.</p>\n\n# Python runs in browser\nprint("Ready to practice!")`}</code>
              </pre>
              <span className="text-[11px] text-slate-400">Sandboxed iframe · Pyodide</span>
            </div>
            <div className="flex flex-1 flex-col p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                All Levels · Interactive Sandbox · Instant Output
              </p>
              <h3 className="mt-2 font-display text-xl font-bold text-slate-900 dark:text-white">
                Try It Playground
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                Jump straight into a blank split-pane workspace to experiment with HTML, CSS, JavaScript, Python, or C snippets side by side.
              </p>
              <div className="mt-auto pt-5">
                <button
                  type="button"
                  onClick={onOpenEditor}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-teal-800 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
                >
                  <Code2 className="h-4 w-4" />
                  <span>Launch Editor</span>
                </button>
              </div>
            </div>
          </article>
        </div>
      </section>

      {/* How CodeXSkill works — 3 simple steps */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
        <div className="border-t border-slate-200 pt-12 dark:border-slate-800">
          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            How Every Lesson Works
          </h2>
          <div className="mt-8 grid gap-8 md:grid-cols-3">
            <div>
              <p className="font-mono text-xs font-medium text-teal-700 dark:text-teal-300">
                Step 01
              </p>
              <h3 className="mt-2 font-display text-lg font-semibold text-slate-900 dark:text-white">
                Read a calm explanation
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                Each lesson pairs plain-English paragraphs with one real-life analogy, commented code, and common mistakes to avoid.
              </p>
            </div>
            <div>
              <p className="font-mono text-xs font-medium text-teal-700 dark:text-teal-300">
                Step 02
              </p>
              <h3 className="mt-2 font-display text-lg font-semibold text-slate-900 dark:text-white">
                Change and run the code
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                HTML, CSS, and JavaScript run safely inside an isolated browser frame. Python runs directly in your browser with Pyodide, and C displays verified sample output.
              </p>
            </div>
            <div>
              <p className="font-mono text-xs font-medium text-teal-700 dark:text-teal-300">
                Step 03
              </p>
              <h3 className="mt-2 font-display text-lg font-semibold text-slate-900 dark:text-white">
                Quiz yourself and ask doubts
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                Every topic includes 3 hint-first practice questions, a 5-question quiz with instant explanations, and an AI tutor that reads your current code.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
