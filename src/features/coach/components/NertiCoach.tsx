'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useToast } from '@/components/ui/ToastProvider';

type CoachMessage = {
  role: 'user' | 'assistant';
  content: string;
};

export function NertiCoach() {
  const toast = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<CoachMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState('');
  const [requiresSignIn, setRequiresSignIn] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ block: 'end', behavior: 'smooth' });
  }, [messages, isSending]);

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = draft.trim();
    if (!content || isSending) return;

    const nextMessages = [...messages, { role: 'user' as const, content }];
    setMessages(nextMessages);
    setDraft('');
    setError('');
    setRequiresSignIn(false);
    setIsSending(true);

    try {
      const response = await fetch('/api/coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: nextMessages.slice(-8) }),
      });
      const payload: unknown = await response.json();

      if (!response.ok) {
        const errorMessage =
          typeof payload === 'object' && payload !== null && 'error' in payload && typeof payload.error === 'string'
            ? payload.error
            : 'N-Tech AI could not respond right now. Please try again.';
        setRequiresSignIn(response.status === 401);
        setError(errorMessage);
        toast(errorMessage, 'error');
        return;
      }

      if (typeof payload !== 'object' || payload === null || !('message' in payload) || typeof payload.message !== 'string') {
        throw new Error('Invalid response from N-Tech AI.');
      }

      const assistantMessage = payload.message;
      setMessages((current) => [...current, { role: 'assistant', content: assistantMessage }]);
    } catch {
      const message = 'N-Tech AI could not respond right now. Please try again.';
      setError(message);
      toast(message, 'error');
    } finally {
      setIsSending(false);
    }
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-3">
      {isOpen ? (
        <section
          aria-labelledby="nerti-title"
          aria-modal="false"
          className="flex max-h-[min(34rem,calc(100dvh-7rem))] w-[min(22rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-xl border border-neutral-300 bg-white shadow-xl"
          role="dialog"
        >
          <div className="flex items-start justify-between gap-4 border-b border-neutral-200 p-4">
            <div>
              <h2 id="nerti-title" className="font-semibold">N-Tech AI</h2>
              <p className="mt-1 text-xs text-neutral-600">Your learning coach</p>
            </div>
            <button
              type="button"
              aria-label="Close N-Tech AI"
              className="rounded-md p-1 text-neutral-700 hover:bg-neutral-100"
              onClick={() => {
                setIsOpen(false);
                triggerRef.current?.focus();
              }}
            >
              <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-5 w-5">
                <path d="m5 5 10 10M15 5 5 15" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
              </svg>
            </button>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-4" role="log" aria-live="polite" aria-relevant="additions">
            <div className="max-w-[90%] rounded-lg bg-neutral-100 p-3 text-sm leading-6">
              <p>Hi, I&apos;m your N-Tech coach. I&apos;ll help you work through concepts with questions and hints, not just give away the answer.</p>
            </div>
            {messages.map((message, index) => (
              <div
                key={`${index}-${message.role}`}
                className={`max-w-[90%] whitespace-pre-wrap rounded-lg p-3 text-sm leading-6 ${
                  message.role === 'user' ? 'ml-auto bg-black text-white' : 'bg-neutral-100'
                }`}
              >
                {message.content}
              </div>
            ))}
            {isSending ? (
              <p className="text-sm text-neutral-600" role="status">N-Tech AI is thinking…</p>
            ) : null}
            <div ref={messagesEndRef} />
            <p className="text-xs leading-5 text-neutral-600">
              Your messages are sent to Google Gemini to generate replies. AI can be wrong; don&apos;t share passwords or private information.
            </p>
            {error ? (
              <div className="text-sm text-red-700" role="alert">
                {error}{requiresSignIn ? <> <Link className="underline" href="/sign-in">Sign in</Link></> : null}
              </div>
            ) : null}
          </div>

          <div className="border-t border-neutral-200 p-3">
            <form onSubmit={sendMessage}>
              <label htmlFor="nerti-message" className="sr-only">Message N-Tech AI</label>
              <textarea
                id="nerti-message"
                rows={2}
                maxLength={2000}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                disabled={isSending}
                placeholder="Ask a question about your lesson..."
                className="w-full resize-none rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-700 placeholder:text-neutral-500 disabled:cursor-not-allowed"
              />
              <div className="mt-2 flex items-center justify-between gap-3">
                <span className="text-xs text-neutral-600">For signed-in learners</span>
                <button
                  type="submit"
                  disabled={isSending || !draft.trim()}
                  className="rounded-md bg-black px-3 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isSending ? 'Sending…' : 'Send'}
                </button>
              </div>
            </form>
          </div>
        </section>
      ) : null}

      <button
        ref={triggerRef}
        type="button"
        aria-expanded={isOpen}
        aria-label={isOpen ? 'Close N-Tech AI coach' : 'Open N-Tech AI coach'}
        className="inline-flex min-h-12 items-center gap-2 rounded-full border border-black bg-black px-5 py-3 text-sm font-semibold text-white shadow-lg transition-colors hover:bg-neutral-800"
        onClick={() => setIsOpen((open) => !open)}
      >
        <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-5 w-5">
          <path d="M3.5 4.5h13v9h-7l-4 3v-3h-2v-9Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M7 8h6M7 10.5h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
        Ask N-Tech AI
      </button>
    </div>
  );
}
