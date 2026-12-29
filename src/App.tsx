import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Moon, Sun } from 'lucide-react';
import type {
  AssistantContextPayload,
  CourseId,
  UserProgress,
  ViewRoute,
} from './types';
import {
  COURSES,
  LESSONS,
  getCourseById,
  getLessonById,
  getLessonsForCourse,
} from './utils/courseLoader';
import {
  createEmptyProgress,
  toggleLessonCompletion,
} from './utils/learningLogic';
import {
  loadAssistantLanguage,
  loadProgress,
  loadTheme,
  saveAssistantLanguage,
  saveProgress,
  saveTheme,
} from './utils/storage';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { HomeView } from './components/HomeView';
import { LessonView } from './components/LessonView';
import { TryItEditor } from './components/TryItEditor';
import { AssistantPanel } from './components/AssistantPanel';

export default function App() {
  const [route, setRoute] = useState<ViewRoute>({ page: 'home' });
  const [progress, setProgress] = useState<UserProgress>(() => loadProgress());
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadTheme());
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [assistantLanguage, setAssistantLanguage] = useState<string>(() =>
    loadAssistantLanguage()
  );
  const [queuedPrompt, setQueuedPrompt] = useState<string | null>(null);
  const [editorCode, setEditorCode] = useState<string>('');
  const [editorOutput, setEditorOutput] = useState<string>('');
  const [standaloneCourseId, setStandaloneCourseId] = useState<CourseId>('html');

  useEffect(() => {
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  useEffect(() => {
    saveAssistantLanguage(assistantLanguage);
  }, [assistantLanguage]);

  const activeLesson = useMemo(() => {
    if (route.page === 'lesson') {
      return getLessonById(route.lessonId) ?? getLessonsForCourse(route.courseId)[0];
    }
    return undefined;
  }, [route]);

  const activeCourse = useMemo(() => {
    if (route.page === 'lesson') {
      return getCourseById(route.courseId);
    }
    if (route.page === 'editor') {
      return getCourseById(standaloneCourseId);
    }
    return undefined;
  }, [route, standaloneCourseId]);

  const standaloneStarterLesson = useMemo(
    () => getLessonsForCourse(standaloneCourseId)[0],
    [standaloneCourseId]
  );

  // Build live AI context matching whichever page/editor the student is on
  const assistantContext = useMemo<AssistantContextPayload>(() => {
    if (route.page === 'lesson' && activeLesson && activeCourse) {
      return {
        courseTitle: activeCourse.title,
        lessonId: activeLesson.id,
        lessonTitle: activeLesson.title,
        lessonSummary: activeLesson.summary,
        practiceQuestions: activeLesson.practiceQuestions.map((pq) => ({
          prompt: pq.prompt,
          hint: pq.hint,
          answer: pq.answer,
        })),
        editorCode: editorCode || activeLesson.starterCode,
        editorLanguage: activeCourse.title,
        editorOutput,
      };
    }

    if (route.page === 'editor' && activeCourse) {
      return {
        courseTitle: activeCourse.title,
        lessonTitle: `${activeCourse.title} Sandbox`,
        lessonSummary: activeCourse.description,
        editorCode: editorCode || standaloneStarterLesson?.starterCode || '',
        editorLanguage: activeCourse.title,
        editorOutput,
      };
    }

    return {};
  }, [route, activeLesson, activeCourse, editorCode, editorOutput, standaloneStarterLesson]);

  const handleNavigateHome = () => {
    setRoute({ page: 'home' });
    setEditorCode('');
    setEditorOutput('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenLesson = (
    courseId: CourseId,
    lessonId: string,
    tab: 'learn' | 'try' | 'quiz' = 'learn'
  ) => {
    const lesson = getLessonById(lessonId) ?? getLessonsForCourse(courseId)[0];
    if (!lesson) return;
    setRoute({ page: 'lesson', courseId, lessonId: lesson.id, tab });
    setEditorCode(lesson.starterCode);
    setEditorOutput(lesson.expectedOutput.previewText ?? '');
    setProgress((prev) => ({ ...prev, lastVisitedLessonId: lesson.id }));
  };

  const handleSelectCourse = (courseId: CourseId) => {
    const courseLessons = getLessonsForCourse(courseId);
    if (courseLessons.length === 0) return;
    handleOpenLesson(courseId, courseLessons[0].id, 'learn');
  };

  const handleStartLearning = () => {
    if (progress.lastVisitedLessonId) {
      const saved = getLessonById(progress.lastVisitedLessonId);
      if (saved) {
        handleOpenLesson(saved.courseId, saved.id, 'learn');
        return;
      }
    }
    handleSelectCourse('html');
  };

  const handleOpenEditor = (courseId?: CourseId) => {
    const targetCourse = courseId ?? (route.page === 'lesson' ? route.courseId : 'html');
    setStandaloneCourseId(targetCourse);
    const starter = getLessonsForCourse(targetCourse)[0];
    setEditorCode(starter?.starterCode ?? '');
    setEditorOutput(starter?.expectedOutput.previewText ?? '');
    setRoute({ page: 'editor', courseId: targetCourse });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleComplete = (lessonId: string) => {
    setProgress((prev) => toggleLessonCompletion(prev, lessonId));
  };

  const handleCompleteQuiz = (lessonId: string, score: number, total: number) => {
    setProgress((prev) => {
      const existing = prev.quizScores[lessonId];
      const bestScore = existing ? Math.max(existing.score, score) : score;
      return {
        ...prev,
        quizScores: {
          ...prev.quizScores,
          [lessonId]: {
            score: bestScore,
            total,
            updatedAt: new Date().toISOString(),
          },
        },
      };
    });
  };

  const handleResetProgress = () => {
    setProgress(createEmptyProgress());
  };

  const handleAskAiPrompt = (prompt: string) => {
    setQueuedPrompt(prompt);
    setAssistantOpen(true);
  };

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-slate-900 dark:bg-[#0B1120] dark:text-slate-100">
      <Header
        courses={COURSES}
        route={route}
        onNavigateHome={handleNavigateHome}
        onSelectCourse={handleSelectCourse}
        onStartLearning={handleStartLearning}
      />

      <main className="flex flex-1 flex-col">
        {route.page === 'home' && (
          <HomeView
            courses={COURSES}
            lessons={LESSONS}
            progress={progress}
            theme={theme}
            onToggleTheme={handleToggleTheme}
            onStartLearning={handleStartLearning}
            onSelectCourse={handleSelectCourse}
            onOpenLesson={(courseId, lessonId) => handleOpenLesson(courseId, lessonId, 'learn')}
            onOpenEditor={() => handleOpenEditor()}
          />
        )}

        {route.page === 'lesson' && activeLesson && activeCourse && (
          <LessonView
            courses={COURSES}
            course={activeCourse}
            courseLessons={getLessonsForCourse(activeCourse.id)}
            allLessons={LESSONS}
            lesson={activeLesson}
            activeTab={route.tab ?? 'learn'}
            progress={progress}
            theme={theme}
            onToggleTheme={handleToggleTheme}
            onChangeTab={(tab) => setRoute({ ...route, tab })}
            onNavigateHome={handleNavigateHome}
            onSelectCourse={handleSelectCourse}
            onSelectLesson={handleOpenLesson}
            onToggleComplete={handleToggleComplete}
            onCompleteQuiz={handleCompleteQuiz}
            onEditorCodeChange={setEditorCode}
            onEditorOutputChange={setEditorOutput}
            onAskAiPrompt={handleAskAiPrompt}
          />
        )}

        {route.page === 'editor' && activeCourse && (
          <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <button
                  type="button"
                  onClick={handleNavigateHome}
                  className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-teal-700 dark:text-slate-400 dark:hover:text-teal-300"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Back to Home</span>
                </button>
                <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                  Try it Yourself Editor
                </h1>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  Switch between HTML, CSS, JavaScript, Python (Pyodide), and C sample output anytime.
                </p>
              </div>
              <button
                type="button"
                onClick={handleToggleTheme}
                aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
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

            <TryItEditor
              course={activeCourse}
              courses={COURSES}
              allowLanguageSwitch
              initialCode={standaloneStarterLesson?.starterCode ?? ''}
              sampleOutputText={standaloneStarterLesson?.expectedOutput.previewText}
              filename={standaloneStarterLesson?.codeExample.filename}
              onSwitchLanguage={(nextId) => {
                setStandaloneCourseId(nextId);
                const starter = getLessonsForCourse(nextId)[0];
                setEditorCode(starter?.starterCode ?? '');
                setEditorOutput(starter?.expectedOutput.previewText ?? '');
              }}
              onCodeChange={setEditorCode}
              onOutputChange={setEditorOutput}
              onAskAiError={(code, output) => {
                setEditorCode(code);
                if (output) setEditorOutput(output);
                handleAskAiPrompt(
                  'Please inspect the code in my editor and find any error or suggest one simple improvement.'
                );
              }}
            />
          </div>
        )}
      </main>

      <Footer
        courses={COURSES}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onSelectCourse={handleSelectCourse}
        onOpenEditor={() => handleOpenEditor()}
        onResetProgress={handleResetProgress}
      />

      <AssistantPanel
        isOpen={assistantOpen}
        onToggleOpen={setAssistantOpen}
        preferredLanguage={assistantLanguage}
        onChangeLanguage={setAssistantLanguage}
        context={assistantContext}
        queuedPrompt={queuedPrompt}
        onConsumeQueuedPrompt={() => setQueuedPrompt(null)}
      />
    </div>
  );
}
