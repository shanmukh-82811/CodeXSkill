export const ALLOWED_LANGUAGES = [
  'English',
  'Spanish',
  'Hindi',
  'Telugu',
  'Tamil',
  'French',
  'German',
  'Portuguese',
  'Japanese',
  'Arabic',
  'Chinese',
] as const;

export type AllowedLanguage = (typeof ALLOWED_LANGUAGES)[number];

export interface SanitizedContext {
  courseTitle?: string;
  lessonTitle?: string;
  lessonSummary?: string;
  practiceQuestions?: Array<{ prompt: string; hint: string; answer: string }>;
  editorCode?: string;
  editorLanguage?: string;
  editorOutput?: string;
}

export function normalizeLanguage(raw: unknown): AllowedLanguage {
  if (typeof raw !== 'string') return 'English';
  const match = ALLOWED_LANGUAGES.find(
    (lang) => lang.toLowerCase() === raw.trim().toLowerCase()
  );
  return match ?? 'English';
}

export function buildTutorSystemInstruction(
  language: AllowedLanguage,
  context: SanitizedContext
): string {
  const parts: string[] = [
    'You are the friendly CodeXSkill Doubt Assistant helping absolute beginners learn programming.',
    `Always reply in ${language}, using short, clear sentences and everyday words.`,
    'Keep explanations concise (usually 2–5 short sentences or a tiny code snippet inside triple backticks). Avoid intimidating jargon unless you explain it in 5 words.',
    'PRACTICE QUESTION RULE (very important): If the student asks about one of the lesson practice questions, give a gentle HINT first and do NOT reveal the full final answer yet. Only give the full answer if the conversation history shows they already received a hint or explicitly insist a second time for the full solution.',
    'HONESTY RULE: If something is ambiguous, missing, or you are unsure, say so clearly and ask a quick clarifying question.',
    'FOCUS RULE: If the student asks something completely unrelated to coding or this lesson (for example movies, sports scores, or cooking recipes unrelated to the HTML example), politely decline in one sentence and invite them back to the current coding lesson.',
    'When reviewing code in the editor, look carefully for missing closing tags, missing quotes, missing semicolons, indentation mistakes, typos, or wrong variable names. Point out the exact line and show the smallest fix.',
    'When asked to "Quiz me", ask ONE short beginner-friendly question about the current lesson without giving away the answer right away.',
  ];

  if (context.courseTitle || context.lessonTitle) {
    parts.push('');
    parts.push('--- CURRENT LESSON CONTEXT ---');
    if (context.courseTitle) parts.push(`Course: ${context.courseTitle}`);
    if (context.lessonTitle) parts.push(`Lesson: ${context.lessonTitle}`);
    if (context.lessonSummary) parts.push(`Summary: ${context.lessonSummary}`);
  }

  if (context.practiceQuestions && context.practiceQuestions.length > 0) {
    parts.push('');
    parts.push('Practice questions in this lesson (remember hint-first rule):');
    context.practiceQuestions.slice(0, 5).forEach((pq, idx) => {
      parts.push(
        `${idx + 1}. Q: ${pq.prompt} | Hint: ${pq.hint} | Answer: ${pq.answer}`
      );
    });
  }

  if (context.editorCode) {
    parts.push('');
    parts.push(
      `--- STUDENT EDITOR CODE (${context.editorLanguage || 'code'}) ---`
    );
    parts.push(context.editorCode);
  }

  if (context.editorOutput) {
    parts.push('');
    parts.push('--- LAST OUTPUT / ERROR ---');
    parts.push(context.editorOutput);
  }

  return parts.join('\n');
}
