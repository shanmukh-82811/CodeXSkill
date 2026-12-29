import { Moon, Sun } from 'lucide-react';
import type { CourseId, CourseMeta } from '../types';

interface FooterProps {
  courses: CourseMeta[];
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onSelectCourse: (courseId: CourseId) => void;
  onOpenEditor: () => void;
  onResetProgress: () => void;
}

export function Footer({
  courses,
  theme,
  onToggleTheme,
  onSelectCourse,
  onOpenEditor,
  onResetProgress,
}: FooterProps) {
  return (
    <footer className="border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0B1120]">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
        <div>
          <p className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
            CodeXSkill
          </p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Clear beginner tutorials with live practice, quizzes, and a built-in doubt tutor.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-slate-600 dark:text-slate-300">
          {courses.map((course) => (
            <button
              key={course.id}
              type="button"
              onClick={() => onSelectCourse(course.id)}
              className="transition-colors hover:text-teal-700 dark:hover:text-teal-300 whitespace-nowrap"
            >
              {course.shortTitle}
            </button>
          ))}
          <button
            type="button"
            onClick={onOpenEditor}
            className="transition-colors hover:text-teal-700 dark:hover:text-teal-300 whitespace-nowrap"
          >
            Try It Editor
          </button>
          <button
            type="button"
            onClick={onResetProgress}
            className="text-slate-500 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 whitespace-nowrap"
          >
            Reset progress
          </button>
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="h-3.5 w-3.5" />
                <span>Light mode</span>
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5" />
                <span>Dark mode</span>
              </>
            )}
          </button>
        </div>
      </div>
    </footer>
  );
}
