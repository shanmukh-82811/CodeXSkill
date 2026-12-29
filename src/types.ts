export type CourseId = 'html' | 'css' | 'javascript' | 'python' | 'c';

export type RunnerMode = 'iframe' | 'pyodide' | 'static';

export interface CourseMeta {
  id: CourseId;
  title: string;
  shortTitle: string;
  tagline: string;
  description: string;
  level: string;
  runnerMode: RunnerMode;
  runnerLabel: string;
  image: string;
  accentClass: string;
  fileExtension: string;
}

export interface KeyPoint {
  term: string;
  detail: string;
}

export interface LineNote {
  lines: string;
  note: string;
}

export interface CommonMistake {
  title: string;
  wrong: string;
  right: string;
  why: string;
}

export interface PracticeQuestion {
  id: string;
  prompt: string;
  hint: string;
  answer: string;
  starterCode?: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface LessonData {
  id: string;
  courseId: CourseId;
  order: number;
  title: string;
  shortTitle: string;
  duration: string;
  summary: string;
  explanation: string[];
  keyPoints: KeyPoint[];
  analogy: {
    title: string;
    story: string;
  };
  codeExample: {
    filename: string;
    language: CourseId;
    code: string;
    lineNotes: LineNote[];
  };
  expectedOutput: {
    description: string;
    previewType: CourseId;
    previewText?: string;
    sampleHtml?: string;
  };
  commonMistakes: CommonMistake[];
  practiceQuestions: PracticeQuestion[];
  quiz: QuizQuestion[];
  starterCode: string;
}

export interface UserProgress {
  completedLessonIds: string[];
  quizScores: Record<string, { score: number; total: number; updatedAt: string }>;
  lastVisitedLessonId?: string;
}

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  error?: boolean;
}

export type QuickActionType =
  | 'explain-simpler'
  | 'another-example'
  | 'find-error'
  | 'quiz-me';

export interface AssistantContextPayload {
  courseTitle?: string;
  lessonId?: string;
  lessonTitle?: string;
  lessonSummary?: string;
  practiceQuestions?: Array<{ prompt: string; hint: string; answer: string }>;
  editorCode?: string;
  editorLanguage?: string;
  editorOutput?: string;
}

export type ViewRoute =
  | { page: 'home' }
  | { page: 'lesson'; courseId: CourseId; lessonId: string; tab?: 'learn' | 'try' | 'quiz' }
  | { page: 'editor'; courseId?: CourseId; lessonId?: string };
