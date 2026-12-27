'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';

export function QuickQuiz({
  question,
  options,
  answer,
  onCorrect,
}: {
  question: string;
  options: string[];
  answer: number;
  onCorrect: () => void;
}) {
  const [selected, setSelected] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const correct = selected === answer;

  return (
    <section className="flex flex-col gap-3" aria-labelledby="quick-quiz-heading">
      <h2 id="quick-quiz-heading" className="text-xl font-semibold">Quick quiz</h2>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 font-medium">{question}</legend>
        {options.map((option, index) => (
          <label key={option} className="flex items-start gap-2 text-sm">
            <input
              type="radio"
              name="lesson-quiz"
              value={index}
              checked={selected === index}
              onChange={() => {
                setSelected(index);
                setChecked(false);
              }}
            />
            <span>{option}</span>
          </label>
        ))}
      </fieldset>
      <div>
        <Button
          type="button"
          variant="secondary"
          disabled={selected === null || (checked && correct)}
          onClick={() => {
            setChecked(true);
            if (selected === answer) onCorrect();
          }}
        >
          Check answer
        </Button>
      </div>
      <p role="status" className="min-h-5 text-sm">
        {checked ? (correct ? 'Correct.' : 'Not quite. Try again.') : ''}
      </p>
    </section>
  );
}
