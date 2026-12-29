import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSandboxSrcDoc,
  createEmptyProgress,
  getAdjacentLessons,
  getCourseProgress,
  gradeQuiz,
  parseAssistantMessage,
  searchCurriculum,
  toggleLessonCompletion,
} from './learningLogic';
import type { CourseMeta, LessonData } from '../types';

const sampleCourses: CourseMeta[] = [
  {
    id: 'html',
    title: 'HTML',
    shortTitle: 'HTML',
    tagline: 'Structure',
    description: 'Web structure',
    level: 'Beginner',
    runnerMode: 'iframe',
    runnerLabel: 'Live preview',
    image: '/test.jpg',
    accentClass: '',
    fileExtension: '.html',
  },
  {
    id: 'python',
    title: 'Python',
    shortTitle: 'Python',
    tagline: 'Readable',
    description: 'Clear code',
    level: 'Beginner',
    runnerMode: 'pyodide',
    runnerLabel: 'Pyodide',
    image: '/test2.jpg',
    accentClass: '',
    fileExtension: '.py',
  },
];

const sampleLessons: LessonData[] = [
  {
    id: 'html-1',
    courseId: 'html',
    order: 1,
    title: 'Intro to HTML',
    shortTitle: 'Intro',
    duration: '5 min',
    summary: 'Your first webpage tags.',
    explanation: ['HTML uses angle brackets.'],
    keyPoints: [{ term: '<body>', detail: 'Visible page area' }],
    analogy: { title: 'Blueprint', story: 'Newspaper layout' },
    codeExample: { filename: 'a.html', language: 'html', code: '<h1>Hi</h1>', lineNotes: [] },
    expectedOutput: { description: 'Heading', previewType: 'html', sampleHtml: '<h1>Hi</h1>' },
    commonMistakes: [],
    practiceQuestions: [],
    quiz: [
      { id: 'q1', question: 'Q1?', options: ['A', 'B'], correctIndex: 0, explanation: 'Because A.' },
      { id: 'q2', question: 'Q2?', options: ['A', 'B'], correctIndex: 1, explanation: 'Because B.' },
      { id: 'q3', question: 'Q3?', options: ['A', 'B'], correctIndex: 0, explanation: 'Because A.' },
    ],
    starterCode: '<h1>Hi</h1>',
  },
  {
    id: 'html-2',
    courseId: 'html',
    order: 2,
    title: 'Headings & Text',
    shortTitle: 'Headings',
    duration: '6 min',
    summary: 'Organize sections using h1 to h6.',
    explanation: ['Pick headings in order.'],
    keyPoints: [{ term: '<h1>', detail: 'Main title' }],
    analogy: { title: 'Book', story: 'Chapters' },
    codeExample: { filename: 'b.html', language: 'html', code: '<h2>Sub</h2>', lineNotes: [] },
    expectedOutput: { description: 'Subheading', previewType: 'html', sampleHtml: '<h2>Sub</h2>' },
    commonMistakes: [],
    practiceQuestions: [],
    quiz: [],
    starterCode: '<h2>Sub</h2>',
  },
  {
    id: 'py-1',
    courseId: 'python',
    order: 1,
    title: 'Hello Python',
    shortTitle: 'Hello',
    duration: '5 min',
    summary: 'Use print() and variables.',
    explanation: ['Python reads like English.'],
    keyPoints: [{ term: 'print()', detail: 'Output text' }],
    analogy: { title: 'Recipe', story: 'Clear steps' },
    codeExample: { filename: 'a.py', language: 'python', code: 'print(1)', lineNotes: [] },
    expectedOutput: { description: '1', previewType: 'python', previewText: '1' },
    commonMistakes: [],
    practiceQuestions: [],
    quiz: [],
    starterCode: 'print(1)',
  },
];

test('toggleLessonCompletion adds and removes lesson IDs', () => {
  let progress = createEmptyProgress();
  progress = toggleLessonCompletion(progress, 'html-1');
  assert.deepEqual(progress.completedLessonIds, ['html-1']);

  progress = toggleLessonCompletion(progress, 'html-1');
  assert.deepEqual(progress.completedLessonIds, []);
});

test('getCourseProgress calculates overall and per-course percentages', () => {
  const progress = { completedLessonIds: ['html-1'], quizScores: {} };
  assert.deepEqual(getCourseProgress(sampleLessons, progress, 'html'), {
    completed: 1,
    total: 2,
    percent: 50,
  });
  assert.deepEqual(getCourseProgress(sampleLessons, progress), {
    completed: 1,
    total: 3,
    percent: 33,
  });
});

test('getAdjacentLessons returns previous and next lessons within same course', () => {
  const first = getAdjacentLessons(sampleLessons, 'html-1');
  assert.equal(first.previous, null);
  assert.equal(first.next?.id, 'html-2');

  const second = getAdjacentLessons(sampleLessons, 'html-2');
  assert.equal(second.previous?.id, 'html-1');
  assert.equal(second.next, null);
});

test('searchCurriculum matches titles, summaries, and key concepts', () => {
  assert.equal(searchCurriculum(sampleCourses, sampleLessons, '').length, 0);
  const byTitle = searchCurriculum(sampleCourses, sampleLessons, 'headings');
  assert.equal(byTitle.length, 1);
  assert.equal(byTitle[0].lesson.id, 'html-2');

  const byKey = searchCurriculum(sampleCourses, sampleLessons, 'print()');
  assert.equal(byKey.length, 1);
  assert.equal(byKey[0].lesson.id, 'py-1');
});

test('gradeQuiz computes score, percentage, and pass threshold', () => {
  const questions = sampleLessons[0].quiz;
  const result = gradeQuiz(questions, { q1: 0, q2: 0, q3: 0 });
  assert.equal(result.score, 2);
  assert.equal(result.total, 3);
  assert.equal(result.answeredCount, 3);
  assert.equal(result.percent, 67);
  assert.equal(result.passed, true);
});

test('buildSandboxSrcDoc escapes script-breaking tags for JS snippets', () => {
  const doc = buildSandboxSrcDoc('console.log("</script><img src=x>");', 'javascript');
  assert.equal(doc.includes('</script><img'), false);
  assert.equal(doc.includes('\\u003c/script>'), true);
});

test('parseAssistantMessage splits paragraphs, bullet lists, and fenced code blocks cleanly', () => {
  const parsed = parseAssistantMessage(
    'Try this snippet:\n\n* **Headings** label titles.\n* **Paragraphs** hold text.\n\n```html\n<p>Hello</p>\n```\n\nNotice the closing slash!'
  );
  assert.equal(parsed.length, 4);
  assert.deepEqual(parsed[0], { type: 'paragraph', content: 'Try this snippet:' });
  assert.deepEqual(parsed[1], {
    type: 'list',
    content: '**Headings** label titles.\n**Paragraphs** hold text.',
    items: ['**Headings** label titles.', '**Paragraphs** hold text.'],
  });
  assert.deepEqual(parsed[2], { type: 'code', language: 'html', content: '<p>Hello</p>' });
  assert.deepEqual(parsed[3], { type: 'paragraph', content: 'Notice the closing slash!' });
});
