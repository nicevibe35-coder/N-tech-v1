import Link from 'next/link';
import { Card } from '@/components/ui/Card';
import type { Track } from '@/lib/types';

export function CompletedCourses({ tracks }: { tracks: Track[] }) {
  return (
    <section aria-labelledby="completed-courses-heading" className="mt-8">
      <h2 id="completed-courses-heading" className="mb-4 text-xl font-semibold">Completed courses</h2>
      {tracks.length === 0 ? (
        <Card>
          <p className="text-sm text-neutral-700">No courses completed yet.</p>
        </Card>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {tracks.map((track) => (
            <li key={track.id}>
              <Card className="h-full">
                <h3 className="font-semibold">
                  <Link href={`/courses/${track.slug}`} className="hover:underline">{track.title}</Link>
                </h3>
                <p className="mt-1 text-sm capitalize text-neutral-600">{track.level}</p>
                {track.summary ? <p className="mt-2 text-sm text-neutral-700">{track.summary}</p> : null}
              </Card>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
