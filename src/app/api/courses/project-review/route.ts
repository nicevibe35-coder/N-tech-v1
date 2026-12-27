import { GoogleGenAI } from '@google/genai';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createSupabaseServerClient } from '@/lib/supabase/server';

const requestSchema = z.object({
  exerciseId: z.string().uuid(),
  code: z.string().min(1).max(20000),
});

export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient();
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError || !auth.user) {
    return NextResponse.json({ error: 'Sign in to submit a project.' }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Send a valid project submission.' }, { status: 400 });
  }

  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'The project submission is invalid or too large.' }, { status: 400 });
  }

  const { data: exercise, error: exerciseError } = await supabase
    .from('exercises')
    .select('title, prompt_md, is_project')
    .eq('id', parsed.data.exerciseId)
    .maybeSingle();
  if (exerciseError) {
    console.error('[project-review] Could not load project:', exerciseError.code);
    return NextResponse.json({ error: 'Project review is temporarily unavailable.' }, { status: 503 });
  }
  if (!exercise || !exercise.is_project) {
    return NextResponse.json({ error: 'That project is not available.' }, { status: 404 });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: 'Project review is not configured yet.' }, { status: 503 });
  }

  const { data: quotaAvailable, error: quotaError } = await supabase.rpc('consume_coach_quota');
  if (quotaError || quotaAvailable === null) {
    console.error('[project-review] Could not verify account quota:', quotaError?.code ?? 'empty response');
    return NextResponse.json({ error: 'Project review is temporarily unavailable.' }, { status: 503 });
  }
  if (!quotaAvailable) {
    return NextResponse.json({ error: 'You have reached the review usage limit. Try again later.' }, { status: 429 });
  }

  const ai = new GoogleGenAI({ apiKey });
  try {
    const interaction = await ai.interactions.create({
      model: process.env.GEMINI_MODEL ?? 'gemini-4-hydrogen',
      input: [
        `Project: ${exercise.title}`,
        `Requirements: ${exercise.prompt_md}`,
        'Learner submission:',
        parsed.data.code,
      ].join('\n\n'),
      system_instruction:
        'Evaluate the learner submission against the project requirements for correctness, completeness, semantic structure, accessibility basics, and maintainability. Return only a JSON object with one integer field named score, from 0 to 100. Do not include feedback or any other fields.',
      store: false,
    });

    const output = interaction.output_text?.trim() ?? '';
    const match = output.match(/\{[\s\S]*\}/);
    const result: unknown = match ? JSON.parse(match[0]) : null;
    if (
      typeof result !== 'object' ||
      result === null ||
      !('score' in result) ||
      typeof result.score !== 'number' ||
      !Number.isInteger(result.score) ||
      result.score < 0 ||
      result.score > 100
    ) {
      console.error('[project-review] Gemini returned an invalid score.');
      return NextResponse.json({ error: 'Project review did not return a valid score. Please try again.' }, { status: 502 });
    }

    return NextResponse.json({ score: result.score });
  } catch (error) {
    console.error('[project-review] Gemini request failed:', error instanceof Error ? error.name : 'Unknown error');
    return NextResponse.json({ error: 'Project review could not be completed. Please try again.' }, { status: 502 });
  }
}
