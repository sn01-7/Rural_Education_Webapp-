import React, { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useMutation } from '@tanstack/react-query';
import { Send, Bot, User, Loader2, AlertCircle, Sparkles } from 'lucide-react';
import api from '../../lib/api';

interface AiResponse {
  answer: string;
  videoId: string;
  language: string;
  mode: 'explain-simple' | 'exam-prep' | 'bilingual';
  followUpQuestions?: string[];
}

type TutorMode = 'explain-simple' | 'exam-prep' | 'bilingual';

interface Message {
  role: 'user' | 'assistant';
  text: string;
  isError?: boolean;
}

const MODE_CONFIG: Array<{
  key: TutorMode;
  label: string;
  emoji: string;
  desc: string;
}> = [
  { key: 'explain-simple', label: 'Simple', emoji: '💡', desc: 'Easy explanation' },
  { key: 'exam-prep', label: 'Exam Prep', emoji: '📝', desc: 'Exam-focused bullets' },
  { key: 'bilingual', label: 'Bilingual', emoji: '🌐', desc: 'Answer in your language + English' },
];

export const AiTutorPanel: React.FC<{ videoId: string }> = ({ videoId }) => {
  const { t, i18n } = useTranslation();
  const [question, setQuestion] = useState('');
  const [mode, setMode] = useState<TutorMode>('explain-simple');
  const [messages, setMessages] = useState<Message[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const mutation = useMutation<
    AiResponse,
    Error,
    { videoId: string; question: string; language: string; mode: string }
  >({
    mutationFn: (payload) =>
      api
        .post<{ success: boolean; data: AiResponse }>('/ai/ask', payload)
        .then((res) => res.data.data),
    onSuccess: (data) => {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: data.answer },
      ]);
      setSuggestions(data.followUpQuestions || []);
    },
    onError: (error: unknown) => {
      const axiosError = error as {
        response?: { data?: { message?: string } };
        message?: string;
      };
      const errorMsg =
        axiosError?.response?.data?.message ||
        axiosError?.message ||
        t('aiTutor.errorNote', 'Something went wrong. Please try again.');
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: errorMsg, isError: true },
      ]);
      setSuggestions([]);
    },
  });

  const handleAsk = () => {
    const trimmed = question.trim();
    if (!trimmed || mutation.isPending) return;
    setMessages((prev) => [...prev, { role: 'user', text: trimmed }]);
    setSuggestions([]);
    mutation.mutate({ videoId, question: trimmed, language: i18n.language, mode });
    setQuestion('');
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleAsk();
    }
  };

  const useSuggestion = (text: string) => {
    setQuestion(text);
    setSuggestions([]);
    inputRef.current?.focus();
  };

  return (
    <div className="rounded-2xl border border-purple-100 bg-white shadow-sm overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-600 to-blue-600 px-5 py-4 flex items-center gap-3">
        <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center flex-shrink-0">
          <Bot className="w-5 h-5 text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-white font-bold text-base leading-tight">
            {t('aiTutor.title', 'AI Tutor')}
          </h3>
          <p className="text-purple-200 text-xs">Ask anything about this video</p>
        </div>
        <Sparkles className="w-4 h-4 text-purple-200 flex-shrink-0" />
      </div>

      {/* Mode selector */}
      <div className="px-4 pt-3 pb-2 border-b border-gray-100">
        <div className="flex gap-2 flex-wrap">
          {MODE_CONFIG.map((m) => (
            <button
              key={m.key}
              type="button"
              onClick={() => setMode(m.key)}
              title={m.desc}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-all ${
                mode === m.key
                  ? 'bg-purple-600 text-white shadow-sm'
                  : 'bg-purple-50 text-purple-700 hover:bg-purple-100'
              }`}
            >
              <span>{m.emoji}</span>
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Messages area */}
      <div className="max-h-72 overflow-y-auto px-4 py-3 space-y-3 bg-gray-50/50">
        {messages.length === 0 && (
          <div className="text-center py-6 text-gray-400">
            <Bot className="w-10 h-10 mx-auto mb-2 text-purple-200" />
            <p className="text-sm">Ask me anything about this video!</p>
            <p className="text-xs mt-1 text-gray-300">Powered by Groq AI</p>
          </div>
        )}

        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`flex gap-2 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
          >
            <div
              className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 ${
                msg.role === 'user'
                  ? 'bg-blue-600'
                  : msg.isError
                  ? 'bg-red-100'
                  : 'bg-purple-100'
              }`}
            >
              {msg.role === 'user' ? (
                <User className="w-4 h-4 text-white" />
              ) : msg.isError ? (
                <AlertCircle className="w-4 h-4 text-red-500" />
              ) : (
                <Bot className="w-4 h-4 text-purple-600" />
              )}
            </div>
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-blue-600 text-white rounded-tr-sm'
                  : msg.isError
                  ? 'bg-red-50 text-red-700 border border-red-200 rounded-tl-sm'
                  : 'bg-white text-gray-800 border border-gray-100 shadow-sm rounded-tl-sm'
              }`}
            >
              {msg.text}
            </div>
          </div>
        ))}

        {/* Loading bubble */}
        {mutation.isPending && (
          <div className="flex gap-2">
            <div className="w-7 h-7 rounded-full bg-purple-100 flex items-center justify-center flex-shrink-0">
              <Bot className="w-4 h-4 text-purple-600" />
            </div>
            <div className="bg-white border border-gray-100 shadow-sm rounded-2xl rounded-tl-sm px-4 py-3 flex items-center gap-2">
              <Loader2 className="w-4 h-4 text-purple-500 animate-spin" />
              <span className="text-sm text-gray-400">Thinking...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Suggestions */}
      {suggestions.length > 0 && (
        <div className="px-4 py-2 border-t border-gray-100 flex flex-wrap gap-2">
          {suggestions.map((s, idx) => (
            <button
              key={`${s}-${idx}`}
              type="button"
              onClick={() => useSuggestion(s)}
              className="rounded-full border border-purple-200 bg-purple-50 px-3 py-1 text-xs text-purple-700 hover:bg-purple-100 transition-colors"
            >
              {s}
            </button>
          ))}
        </div>
      )}

      {/* Input bar */}
      <div className="px-4 py-3 border-t border-gray-100 flex gap-2">
        <input
          ref={inputRef}
          type="text"
          placeholder={t('aiTutor.placeholder', 'Ask a question about this video...')}
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={mutation.isPending}
          className="flex-1 rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-400 focus:border-transparent disabled:opacity-60 transition"
        />
        <button
          onClick={handleAsk}
          disabled={mutation.isPending || !question.trim()}
          className="flex-shrink-0 w-10 h-10 rounded-xl bg-purple-600 hover:bg-purple-700 disabled:opacity-40 disabled:cursor-not-allowed text-white flex items-center justify-center transition-all"
        >
          {mutation.isPending ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Send className="w-4 h-4" />
          )}
        </button>
      </div>
    </div>
  );
};
