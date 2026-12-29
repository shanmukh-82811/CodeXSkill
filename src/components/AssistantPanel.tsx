import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Loader2,
  MessageSquare,
  RotateCcw,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AssistantContextPayload,
  AssistantMessage,
  QuickActionType,
} from '../types';
import { parseAssistantMessage } from '../utils/learningLogic';

const LANGUAGES = [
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
];

const QUICK_ACTIONS: Array<{ id: QuickActionType; label: string; prompt: string }> = [
  {
    id: 'explain-simpler',
    label: 'Explain simpler',
    prompt: 'Please explain the current lesson concept even more simply, like I am brand new to coding.',
  },
  {
    id: 'another-example',
    label: 'Give another example',
    prompt: 'Please give me one fresh, tiny beginner example for this lesson and explain what it outputs.',
  },
  {
    id: 'find-error',
    label: 'Find my error',
    prompt: 'Please inspect the code in my editor and find any error or suggest one simple improvement.',
  },
  {
    id: 'quiz-me',
    label: 'Quiz me',
    prompt: 'Quiz me with one short beginner question from this lesson. Wait for my reply before giving the answer.',
  },
];

interface AssistantPanelProps {
  isOpen: boolean;
  onToggleOpen: (open: boolean) => void;
  preferredLanguage: string;
  onChangeLanguage: (lang: string) => void;
  context: AssistantContextPayload;
  queuedPrompt: string | null;
  onConsumeQueuedPrompt: () => void;
}

function renderInlineFormatted(text: string) {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="rounded bg-slate-200/80 px-1 py-0.5 font-mono text-[12px] text-slate-900 dark:bg-slate-700 dark:text-slate-100"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function AssistantMessageBody({ content }: { content: string }) {
  const blocks = parseAssistantMessage(content);
  return (
    <div className="space-y-2.5 text-sm leading-relaxed">
      {blocks.map((block, idx) => {
        if (block.type === 'code') {
          return (
            <pre
              key={idx}
              className="overflow-x-auto rounded-lg bg-slate-950 p-3 font-mono text-xs leading-5 text-slate-100"
            >
              <code>{block.content}</code>
            </pre>
          );
        }
        if (block.type === 'list' && block.items) {
          return (
            <ul key={idx} className="list-disc space-y-1.5 pl-5">
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx}>{renderInlineFormatted(item)}</li>
              ))}
            </ul>
          );
        }
        return (
          <p key={idx} className="whitespace-pre-wrap">
            {renderInlineFormatted(block.content)}
          </p>
        );
      })}
    </div>
  );
}

export function AssistantPanel({
  isOpen,
  onToggleOpen,
  preferredLanguage,
  onChangeLanguage,
  context,
  queuedPrompt,
  onConsumeQueuedPrompt,
}: AssistantPanelProps) {
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);
  const scrollEndRef = useRef<HTMLDivElement>(null);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    setLastFailedPrompt(null);
    const userMessage: AssistantMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const historySnapshot = messages
      .filter((m) => !m.error)
      .slice(-8)
      .map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      const response = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          preferredLanguage,
          history: historySnapshot,
          context,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        reply?: string;
        error?: string;
      };

      if (!response.ok || !data.reply) {
        const friendlyError =
          data.error ||
          'I had trouble answering just now. Please try again in a few seconds.';
        setLastFailedPrompt(trimmed);
        setMessages((prev) => [
          ...prev,
          {
            id: `e-${Date.now()}`,
            role: 'assistant',
            content: friendlyError,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            error: true,
          },
        ]);
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: data.reply as string,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } catch {
      setLastFailedPrompt(trimmed);
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          content:
            'Could not reach the CodeXSkill server. Please check your connection and retry.',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          error: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && queuedPrompt) {
      const prompt = queuedPrompt;
      onConsumeQueuedPrompt();
      void sendMessage(prompt);
    }
  }, [isOpen, queuedPrompt]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const handleRetry = () => {
    if (!lastFailedPrompt) return;
    void sendMessage(lastFailedPrompt);
  };

  return (
    <>
      {/* Floating chat button on every page */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => onToggleOpen(true)}
          aria-label="Open AI Doubt Assistant"
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-teal-700 px-4 py-3 text-sm font-semibold text-white shadow-lg transition-transform duration-150 hover:scale-[1.03] hover:bg-teal-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:ring-offset-2 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
        >
          <MessageSquare className="h-4 w-4" />
          <span>Ask Tutor</span>
        </button>
      )}

      {/* Slide-over assistant panel */}
      {isOpen && (
        <div
          role="dialog"
          aria-modal="false"
          aria-label="AI Doubt Assistant"
          className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#0F172A]"
        >
          {/* Header */}
          <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-4 py-3.5 dark:border-slate-800">
            <div className="min-w-0">
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                AI Doubt Assistant
              </h2>
              <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                {context.lessonTitle
                  ? `Context: ${context.lessonTitle}${context.editorCode ? ' · Editor code attached' : ''}`
                  : 'Ask anything about HTML, CSS, JavaScript, Python, or C'}
              </p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setMessages([]);
                    setLastFailedPrompt(null);
                  }}
                  aria-label="Clear chat history"
                  className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => onToggleOpen(false)}
                aria-label="Close AI Doubt Assistant"
                className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Language selector + Quick buttons */}
          <div className="border-b border-slate-200 bg-slate-50/70 px-4 py-3 dark:border-slate-800 dark:bg-slate-900/60">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="assistant-lang-select"
                className="text-xs font-medium text-slate-600 dark:text-slate-300"
              >
                Reply language
              </label>
              <select
                id="assistant-lang-select"
                value={preferredLanguage}
                onChange={(e) => onChangeLanguage(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {LANGUAGES.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {QUICK_ACTIONS.map((action) => (
                <button
                  key={action.id}
                  type="button"
                  disabled={loading}
                  onClick={() => void sendMessage(action.prompt)}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-teal-500 hover:text-teal-800 disabled:opacity-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-teal-400 dark:hover:text-teal-200"
                >
                  {action.label}
                </button>
              ))}
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
            {messages.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
                <p className="font-semibold text-slate-900 dark:text-white">
                  Stuck on something?
                </p>
                <p className="mt-1 leading-relaxed">
                  I can see your current lesson and editor code. Tap a quick button above or ask a question in plain English—for practice questions, I will give you a hint first.
                </p>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.role === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[90%] rounded-xl px-3.5 py-2.5 ${
                      msg.role === 'user'
                        ? 'bg-teal-700 text-white dark:bg-teal-500 dark:text-slate-950'
                        : msg.error
                        ? 'border border-red-200 bg-red-50 text-red-900 dark:border-red-900 dark:bg-red-950/40 dark:text-red-100'
                        : 'border border-slate-200 bg-slate-50 text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {msg.error && (
                      <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold">
                        <AlertCircle className="h-3.5 w-3.5" />
                        <span>Could not reply</span>
                      </div>
                    )}
                    <AssistantMessageBody content={msg.content} />
                    {msg.error && lastFailedPrompt && (
                      <button
                        type="button"
                        onClick={handleRetry}
                        className="mt-2 inline-flex items-center gap-1 rounded-md border border-red-300 bg-white px-2.5 py-1 text-xs font-medium text-red-800 hover:bg-red-100 dark:border-red-800 dark:bg-slate-900 dark:text-red-200"
                      >
                        <RotateCcw className="h-3 w-3" />
                        <span>Retry</span>
                      </button>
                    )}
                  </div>
                  <span className="mt-1 text-[11px] text-slate-400 tabular-nums">
                    {msg.timestamp}
                  </span>
                </div>
              ))
            )}

            {loading && (
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-teal-600 dark:text-teal-400" />
                <span>Thinking through your question...</span>
              </div>
            )}
            <div ref={scrollEndRef} />
          </div>

          {/* Composer */}
          <form
            onSubmit={handleSubmit}
            className="border-t border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-[#0F172A]"
          >
            <div className="flex items-center gap-2">
              <label htmlFor="assistant-input" className="sr-only">
                Ask a coding doubt
              </label>
              <input
                id="assistant-input"
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask a question about this lesson or your code..."
                maxLength={1500}
                className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                aria-label="Send message"
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-teal-700 text-white transition-colors hover:bg-teal-800 disabled:opacity-50 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
