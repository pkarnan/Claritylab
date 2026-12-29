import React, { useState } from "react";
import { Loader2, Send } from "lucide-react";
import type { FollowUpMessage } from "../types/lab";

interface FollowUpPanelProps {
  studyTitle: string;
  studyKind: "lab" | "imaging";
  messages: FollowUpMessage[];
  onSendQuestion: (question: string) => Promise<void>;
  isSending: boolean;
  errorMessage: string | null;
}

const LAB_SUGGESTED_QUESTIONS = [
  "Which abnormal results are most clinically significant together?",
  "What confirmatory tests should I discuss with my doctor first?",
  "Could fasting, hydration, or timing explain any borderline values?",
];

const IMAGING_SUGGESTED_QUESTIONS = [
  "What do the notable imaging findings mean in plain language?",
  "Which follow-up scans or correlative blood tests are most helpful?",
  "What symptoms would warrant more urgent medical re-evaluation?",
];

export const FollowUpPanel: React.FC<FollowUpPanelProps> = ({
  studyTitle,
  studyKind,
  messages,
  onSendQuestion,
  isSending,
  errorMessage,
}) => {
  const [input, setInput] = useState("");
  const suggestions =
    studyKind === "imaging"
      ? IMAGING_SUGGESTED_QUESTIONS
      : LAB_SUGGESTED_QUESTIONS;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isSending) return;
    setInput("");
    await onSendQuestion(trimmed);
  };

  return (
    <section
      id="follow-up"
      className="rounded-xl border border-indigo-200/80 bg-gradient-to-br from-white via-sky-50/50 to-indigo-50/60 p-5 sm:p-6 space-y-4 no-print"
    >
      <div>
        <h2 className="text-lg font-semibold text-indigo-950 tracking-tight">
          Study Follow-Up Consultation
        </h2>
        <p className="text-xs text-slate-600 mt-0.5">
          Ask clarifying questions grounded in {studyTitle}
        </p>
      </div>

      {messages.length === 0 && (
        <div className="flex flex-wrap gap-2">
          {suggestions.map((q) => (
            <button
              key={q}
              type="button"
              disabled={isSending}
              onClick={() => onSendQuestion(q)}
              className="px-3 py-1.5 text-xs text-indigo-900 bg-white border border-indigo-200 rounded-md hover:bg-indigo-50 hover:border-indigo-300 transition-colors cursor-pointer text-left"
            >
              {q}
            </button>
          ))}
        </div>
      )}

      {messages.length > 0 && (
        <div className="border border-indigo-200/80 rounded-lg bg-white divide-y divide-indigo-100 overflow-hidden">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`p-4 ${
                msg.role === "user"
                  ? "bg-gradient-to-r from-sky-50/80 to-indigo-50/60"
                  : "bg-white"
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span
                  className={`text-xs font-mono font-medium ${
                    msg.role === "user" ? "text-indigo-700" : "text-teal-700"
                  }`}
                >
                  {msg.role === "user"
                    ? "Your Question"
                    : "Clinical Specialist Synthesis"}
                </span>
                <span className="text-xs font-mono text-slate-400 tabular-nums">
                  {msg.timestamp}
                </span>
              </div>
              <div className="text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
                {msg.content}
              </div>
            </div>
          ))}
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800"
        >
          {errorMessage}
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex items-center gap-2.5">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={
            studyKind === "imaging"
              ? "Ask about a specific imaging finding, region, or follow-up scan..."
              : "Ask about a specific biomarker, pattern, or follow-up test..."
          }
          aria-label="Ask a follow-up question about this diagnostic study"
          disabled={isSending}
          className="flex-1 min-w-0 rounded-lg border border-indigo-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none disabled:bg-slate-50"
        />
        <button
          type="submit"
          disabled={isSending || input.trim().length === 0}
          className="px-4 py-2.5 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-sm font-medium hover:from-blue-700 hover:to-indigo-700 disabled:from-slate-200 disabled:to-slate-200 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
        >
          {isSending ? (
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
          ) : (
            <Send className="w-4 h-4" aria-hidden="true" />
          )}
          <span>Ask</span>
        </button>
      </form>
    </section>
  );
};
