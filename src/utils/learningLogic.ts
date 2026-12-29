import type {
  CourseId,
  CourseMeta,
  LessonData,
  QuizQuestion,
  UserProgress,
} from '../types';

export interface SearchResult {
  course: CourseMeta;
  lesson: LessonData;
  matchReason: string;
}

export function createEmptyProgress(): UserProgress {
  return {
    completedLessonIds: [],
    quizScores: {},
  };
}

export function toggleLessonCompletion(
  progress: UserProgress,
  lessonId: string
): UserProgress {
  const exists = progress.completedLessonIds.includes(lessonId);
  const completedLessonIds = exists
    ? progress.completedLessonIds.filter((id) => id !== lessonId)
    : [...progress.completedLessonIds, lessonId];
  return { ...progress, completedLessonIds };
}

export function getCourseProgress(
  lessons: LessonData[],
  progress: UserProgress,
  courseId?: CourseId
): { completed: number; total: number; percent: number } {
  const scoped = courseId
    ? lessons.filter((l) => l.courseId === courseId)
    : lessons;
  const total = scoped.length;
  if (total === 0) {
    return { completed: 0, total: 0, percent: 0 };
  }
  const completedSet = new Set(progress.completedLessonIds);
  const completed = scoped.filter((l) => completedSet.has(l.id)).length;
  return {
    completed,
    total,
    percent: Math.round((completed / total) * 100),
  };
}

export function getAdjacentLessons(
  lessons: LessonData[],
  currentLessonId: string
): { previous: LessonData | null; next: LessonData | null } {
  const current = lessons.find((l) => l.id === currentLessonId);
  if (!current) {
    return { previous: null, next: null };
  }
  const courseLessons = lessons
    .filter((l) => l.courseId === current.courseId)
    .sort((a, b) => a.order - b.order);
  const index = courseLessons.findIndex((l) => l.id === currentLessonId);
  return {
    previous: index > 0 ? courseLessons[index - 1] : null,
    next: index >= 0 && index < courseLessons.length - 1 ? courseLessons[index + 1] : null,
  };
}

export function searchCurriculum(
  courses: CourseMeta[],
  lessons: LessonData[],
  rawQuery: string
): SearchResult[] {
  const query = rawQuery.trim().toLowerCase();
  if (!query) return [];

  const courseById = new Map(courses.map((c) => [c.id, c]));
  const results: SearchResult[] = [];

  for (const lesson of lessons) {
    const course = courseById.get(lesson.courseId);
    if (!course) continue;

    if (lesson.title.toLowerCase().includes(query)) {
      results.push({ course, lesson, matchReason: 'Lesson title' });
      continue;
    }
    if (
      course.title.toLowerCase().includes(query) ||
      course.shortTitle.toLowerCase().includes(query)
    ) {
      results.push({ course, lesson, matchReason: `${course.title} course` });
      continue;
    }
    if (lesson.summary.toLowerCase().includes(query)) {
      results.push({ course, lesson, matchReason: 'Summary match' });
      continue;
    }
    if (
      lesson.keyPoints.some(
        (kp) =>
          kp.term.toLowerCase().includes(query) ||
          kp.detail.toLowerCase().includes(query)
      )
    ) {
      results.push({ course, lesson, matchReason: 'Key concept' });
      continue;
    }
    if (lesson.explanation.some((p) => p.toLowerCase().includes(query))) {
      results.push({ course, lesson, matchReason: 'Lesson text' });
    }
  }

  return results;
}

export function gradeQuiz(
  questions: QuizQuestion[],
  selectedAnswers: Record<string, number>
): {
  score: number;
  total: number;
  answeredCount: number;
  percent: number;
  passed: boolean;
} {
  const total = questions.length;
  let score = 0;
  let answeredCount = 0;

  for (const q of questions) {
    if (typeof selectedAnswers[q.id] === 'number') {
      answeredCount += 1;
      if (selectedAnswers[q.id] === q.correctIndex) {
        score += 1;
      }
    }
  }

  const percent = total === 0 ? 0 : Math.round((score / total) * 100);
  return {
    score,
    total,
    answeredCount,
    percent,
    passed: total > 0 && score >= Math.ceil(total * 0.6),
  };
}

export function buildSandboxSrcDoc(
  code: string,
  language: CourseId
): string {
  if (language === 'javascript') {
    const safeCodeJson = JSON.stringify(code).replace(/</g, '\\u003c');
    return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    body {
      margin: 0;
      padding: 16px;
      font-family: "IBM Plex Mono", ui-monospace, SFMono-Regular, monospace;
      font-size: 13px;
      line-height: 1.6;
      background: #0f172a;
      color: #e2e8f0;
    }
    .line { padding: 4px 0; border-bottom: 1px solid rgba(148,163,184,0.16); white-space: pre-wrap; word-break: break-word; }
    .err { color: #fca5a5; }
    .muted { color: #94a3b8; font-style: italic; }
  </style>
</head>
<body>
  <div id="out"></div>
  <script>
    (function() {
      var out = document.getElementById('out');
      var count = 0;
      function append(text, cls) {
        count++;
        var div = document.createElement('div');
        div.className = 'line' + (cls ? ' ' + cls : '');
        div.textContent = text;
        out.appendChild(div);
      }
      function formatArg(val) {
        if (typeof val === 'string') return val;
        try { return JSON.stringify(val); } catch (e) { return String(val); }
      }
      var origLog = console.log;
      console.log = function() {
        var parts = Array.prototype.slice.call(arguments).map(formatArg);
        append(parts.join(' '));
        if (origLog) origLog.apply(console, arguments);
      };
      console.error = function() {
        var parts = Array.prototype.slice.call(arguments).map(formatArg);
        append('Error: ' + parts.join(' '), 'err');
      };
      try {
        var userScript = ${safeCodeJson};
        new Function(userScript)();
        if (count === 0) {
          append('Code ran with no console output. Use console.log(...) to print results.', 'muted');
        }
      } catch (err) {
        append(err.name + ': ' + err.message, 'err');
      }
    })();
  </script>
</body>
</html>`;
  }

  return code;
}

export interface MessageBlock {
  type: 'paragraph' | 'code' | 'list';
  content: string;
  items?: string[];
  language?: string;
}

function pushTextBlocks(text: string, blocks: MessageBlock[]): void {
  const chunks = text.split(/\n{2,}/);
  for (const rawChunk of chunks) {
    const chunk = rawChunk.trim();
    if (!chunk) continue;

    const lines = chunk.split('\n').map((l) => l.trim()).filter(Boolean);
    const listItems: string[] = [];
    const proseLines: string[] = [];

    const flushProse = () => {
      if (proseLines.length > 0) {
        blocks.push({ type: 'paragraph', content: proseLines.join(' ') });
        proseLines.length = 0;
      }
    };
    const flushList = () => {
      if (listItems.length > 0) {
        blocks.push({
          type: 'list',
          content: listItems.join('\n'),
          items: [...listItems],
        });
        listItems.length = 0;
      }
    };

    for (const line of lines) {
      const bulletMatch = line.match(/^(?:\*|-)\s+(.+)$/);
      if (bulletMatch) {
        flushProse();
        listItems.push(bulletMatch[1].trim());
      } else {
        flushList();
        proseLines.push(line);
      }
    }
    flushProse();
    flushList();
  }
}

export function parseAssistantMessage(text: string): MessageBlock[] {
  const blocks: MessageBlock[] = [];
  const regex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    const before = text.slice(lastIndex, match.index).trim();
    if (before) {
      pushTextBlocks(before, blocks);
    }
    blocks.push({
      type: 'code',
      language: match[1] || 'text',
      content: match[2].replace(/\n$/, ''),
    });
    lastIndex = regex.lastIndex;
  }

  const tail = text.slice(lastIndex).trim();
  if (tail) {
    pushTextBlocks(tail, blocks);
  }

  return blocks.length > 0 ? blocks : [{ type: 'paragraph', content: text }];
}
