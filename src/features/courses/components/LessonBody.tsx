import type { Lesson } from '@/lib/types';

export function LessonBody({ lesson }: { lesson: Lesson }) {
  return (
    <div className="flex flex-col gap-6 leading-relaxed">
      <section>
        <h2 className="text-xl font-semibold">Explanation</h2>
        <p className="mt-2 whitespace-pre-line">{lesson.explanation}</p>
      </section>
      <section>
        <h2 className="text-xl font-semibold">Why it&apos;s needed</h2>
        <p className="mt-2 whitespace-pre-line">{lesson.why_needed}</p>
      </section>
      <section>
        <h2 className="text-xl font-semibold">Code example</h2>
        <pre className="mt-2 overflow-x-auto rounded-lg bg-neutral-950 p-4 text-sm leading-6 text-white">
          <code>{lesson.code_example}</code>
        </pre>
      </section>
      <section>
        <h2 className="text-xl font-semibold">How it&apos;s used</h2>
        <p className="mt-2 whitespace-pre-line">{lesson.how_used}</p>
      </section>
    </div>
  );
}
