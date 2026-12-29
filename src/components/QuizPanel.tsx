import { useEffect, useState } from 'react';
import { CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import type { QuizQuestion } from '../types';
import { gradeQuiz } from '../utils/learningLogic';

interface QuizPanelProps {
  lessonId: string;
  lessonTitle: string;
  questions: QuizQuestion[];
  savedScore?: { score: number; total: number; updatedAt: string };
  onCompleteQuiz: (score: number, total: number) => void;
  onMarkLessonComplete: () => void;
  isLessonCompleted: boolean;
}

export function QuizPanel({
  lessonId,
  lessonTitle,
  questions,
  savedScore,
  onCompleteQuiz,
  onMarkLessonComplete,
  isLessonCompleted,
}: QuizPanelProps) {
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [hasRecorded, setHasRecorded] = useState(false);

  useEffect(() => {
    setSelectedAnswers({});
    setHasRecorded(false);
  }, [lessonId]);

  const summary = gradeQuiz(questions, selectedAnswers);
  const allAnswered = summary.answeredCount === questions.length && questions.length > 0;

  useEffect(() => {
    if (allAnswered && !hasRecorded) {
      setHasRecorded(true);
      onCompleteQuiz(summary.score, summary.total);
    }
  }, [allAnswered, hasRecorded, onCompleteQuiz, summary.score, summary.total]);

  const handleSelect = (questionId: string, optionIndex: number) => {
    if (typeof selectedAnswers[questionId] === 'number') return;
    setSelectedAnswers((prev) => ({
      ...prev,
      [questionId]: optionIndex,
    }));
  };

  const handleRetry = () => {
    setSelectedAnswers({});
    setHasRecorded(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Topic Quiz: {lessonTitle}
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Answer all {questions.length} questions for instant feedback and plain-English explanations.
          </p>
        </div>

        <div className="text-right">
          <p className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {summary.answeredCount} / {summary.total} answered
          </p>
          {savedScore && (
            <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
              Best saved: {savedScore.score}/{savedScore.total}
            </p>
          )}
        </div>
      </div>

      {/* Question list */}
      <div className="space-y-5">
        {questions.map((q, qIdx) => {
          const picked = selectedAnswers[q.id];
          const isAnswered = typeof picked === 'number';
          const isCorrect = isAnswered && picked === q.correctIndex;

          return (
            <article
              key={q.id}
              className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111827]"
            >
              <p className="text-xs font-medium text-teal-700 dark:text-teal-300">
                Question {qIdx + 1} of {questions.length}
              </p>
              <h3 className="mt-1.5 text-base font-semibold text-slate-900 dark:text-white">
                {q.question}
              </h3>

              <div className="mt-4 grid gap-2.5">
                {q.options.map((option, oIdx) => {
                  const isThisPicked = picked === oIdx;
                  const isRightOption = oIdx === q.correctIndex;

                  let styleClass =
                    'border-slate-200 bg-slate-50 text-slate-800 hover:border-teal-500 hover:bg-teal-50/60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-teal-400 dark:hover:bg-teal-950/30';

                  if (isAnswered) {
                    if (isRightOption) {
                      styleClass =
                        'border-emerald-500 bg-emerald-50 text-emerald-950 dark:border-emerald-500/80 dark:bg-emerald-950/50 dark:text-emerald-100';
                    } else if (isThisPicked) {
                      styleClass =
                        'border-red-500 bg-red-50 text-red-950 dark:border-red-500/80 dark:bg-red-950/50 dark:text-red-100';
                    } else {
                      styleClass =
                        'border-slate-200 bg-slate-50/60 text-slate-500 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-500';
                    }
                  }

                  return (
                    <button
                      key={oIdx}
                      type="button"
                      disabled={isAnswered}
                      onClick={() => handleSelect(q.id, oIdx)}
                      className={`flex w-full items-center justify-between gap-3 rounded-lg border px-4 py-3 text-left text-sm transition-colors disabled:cursor-default ${styleClass}`}
                    >
                      <span>{option}</span>
                      {isAnswered && isRightOption && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 whitespace-nowrap shrink-0 dark:text-emerald-300">
                          <CheckCircle2 className="h-4 w-4" />
                          Correct
                        </span>
                      )}
                      {isAnswered && isThisPicked && !isRightOption && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 whitespace-nowrap shrink-0 dark:text-red-300">
                          <XCircle className="h-4 w-4" />
                          Your choice
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {isAnswered && (
                <div
                  className={`mt-4 rounded-lg border p-3.5 text-sm leading-relaxed ${
                    isCorrect
                      ? 'border-emerald-200 bg-emerald-50/70 text-emerald-950 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-100'
                      : 'border-amber-200 bg-amber-50/70 text-amber-950 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-100'
                  }`}
                >
                  <p className="font-semibold">
                    {isCorrect ? 'Spot on!' : 'Not quite — here is why:'}
                  </p>
                  <p className="mt-1">{q.explanation}</p>
                </div>
              )}
            </article>
          );
        })}
      </div>

      {/* Results summary */}
      {allAnswered && (
        <div className="flex flex-col gap-4 rounded-xl border border-teal-200 bg-teal-50 p-6 sm:flex-row sm:items-center sm:justify-between dark:border-teal-900 dark:bg-teal-950/40">
          <div>
            <p className="font-mono text-xs font-semibold text-teal-800 dark:text-teal-300">
              Quiz Complete · {summary.percent}%
            </p>
            <h3 className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white">
              You scored {summary.score} out of {summary.total}
            </h3>
            <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
              {summary.score === summary.total
                ? 'Perfect score! You clearly understand this topic.'
                : summary.passed
                ? 'Solid work! Review any missed explanation above or continue to the next lesson.'
                : 'Great practice run. Re-read the lesson hints above and try once more whenever ready.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleRetry}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Retry Quiz</span>
            </button>
            {!isLessonCompleted && (
              <button
                type="button"
                onClick={onMarkLessonComplete}
                className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-teal-800 whitespace-nowrap dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>Mark lesson complete</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
