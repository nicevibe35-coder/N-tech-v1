'use client';
import { useState } from 'react';
import type { Exercise } from '@/lib/types';
import { checkCodeContains, checkCss, checkHtml, checkJsOutput, parsePracticeCheck, type CheckResult } from '@/lib/practice';
import { runJavaScript } from '../runJavaScript';
import { Button } from '@/components/ui/Button';
import { TextArea } from '@/components/ui/Field';

export function PracticeExercise({ exercise, onComplete }: { exercise: Exercise; onComplete: () => void }) {
  const [code, setCode] = useState(exercise.starter_code);
  const [result, setResult] = useState<CheckResult | null>(null);
  const [running, setRunning] = useState(false);
  const [projectScore, setProjectScore] = useState<number | null>(null);
  const check = parsePracticeCheck(exercise.practice_check);

  async function runCheck() {
    setRunning(true);
    setResult(null);
    try {
      let nextResult: CheckResult;
      if (check.kind === 'html_contains') {
        nextResult = checkHtml(code, check.selector, check.text);
      } else if (check.kind === 'css_rule') {
        nextResult = checkCss(code, check.selector, check.property, check.value);
      } else if (check.kind === 'js_output') {
        const sandbox = await runJavaScript(code);
        nextResult = sandbox.error
          ? { passed: false, message: sandbox.error }
          : checkJsOutput(sandbox.lines, check.expected);
      } else if (check.kind === 'code_contains') {
        nextResult = checkCodeContains(code, check.fragments);
      } else {
        nextResult = { passed: false, message: 'This exercise has no automatic check yet.' };
      }
      setResult(nextResult);
      if (nextResult.passed) onComplete();
    } finally {
      setRunning(false);
    }
  }

  async function reviewProject() {
    setRunning(true);
    setResult(null);
    try {
      const response = await fetch('/api/courses/project-review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ exerciseId: exercise.id, code }),
      });
      const payload: unknown = await response.json();
      if (!response.ok || typeof payload !== 'object' || payload === null || !('score' in payload) || typeof payload.score !== 'number') {
        const message =
          typeof payload === 'object' && payload !== null && 'error' in payload && typeof payload.error === 'string'
            ? payload.error
            : 'Could not review this project. Please try again.';
        setResult({ passed: false, message });
        return;
      }
      setProjectScore(payload.score);
      onComplete();
    } catch {
      setResult({ passed: false, message: 'Could not review this project. Check your connection and try again.' });
    } finally {
      setRunning(false);
    }
  }

  const inputId = `code-${exercise.id}`;
  return (
    <div className="flex flex-col gap-3">
      <label htmlFor={inputId} className="text-sm font-medium">
        Your {exercise.language.toUpperCase()} code
      </label>
      <TextArea
        id={inputId}
        value={code}
        onChange={(event) => setCode(event.target.value)}
        spellCheck={false}
        maxLength={20000}
        rows={12}
        className="font-mono text-sm"
        aria-describedby={`${inputId}-status`}
      />
      <div className="flex flex-wrap items-center gap-3">
        {exercise.is_project ? (
          <Button onClick={reviewProject} disabled={running}>
            {running ? 'Reviewing…' : 'Submit mini-project'}
          </Button>
        ) : (
          <Button onClick={runCheck} disabled={running}>
            {running ? 'Checking…' : 'Check my code'}
          </Button>
        )}
        <Button variant="ghost" onClick={() => setCode(exercise.starter_code)}>
          Reset code
        </Button>
      </div>
      {exercise.is_project ? (
        <p className="text-xs text-neutral-600">Your code is sent to Google Gemini for a private score. Only you see the result.</p>
      ) : null}
      <p id={`${inputId}-status`} role="status" className="min-h-6 text-sm">
        {result ? (
          <>
            <span className="font-semibold">{result.passed ? 'Passed:' : 'Not yet:'}</span> {result.message}
          </>
        ) : null}
      </p>
      {!exercise.is_project ? (
        <p className="text-xs text-neutral-600">
          Practice checks run in your browser to give quick feedback. They are not graded results.
        </p>
      ) : null}
      {projectScore !== null ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="presentation">
          <section
            className="w-full max-w-sm rounded-xl bg-white p-6 text-center shadow-xl"
            role="dialog"
            aria-modal="true"
            aria-labelledby={`${inputId}-score-heading`}
          >
            <h2 id={`${inputId}-score-heading`} className="sr-only">Project score</h2>
            <p className="text-4xl font-bold">{projectScore}<span className="text-xl">/100</span></p>
            <Button className="mt-5" onClick={() => setProjectScore(null)}>Close</Button>
          </section>
        </div>
      ) : null}
    </div>
  );
}
