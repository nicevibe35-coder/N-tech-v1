import { GoogleGenAI } from '@google/genai';
import { NextResponse } from 'next/server';
import { coachRequestSchema } from '@/features/coach/validation';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();

  if (error || !data.user) {
    return NextResponse.json({ error: 'Sign in to use Nerti.' }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Send a valid chat message.' }, { status: 400 });
  }

  const parsed = coachRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Your message or conversation is too long.' }, { status: 400 });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: 'Nerti is not configured yet. Please try again later.' }, { status: 503 });
  }

  const { data: quotaAvailable, error: quotaError } = await supabase.rpc('consume_coach_quota');
  if (quotaError || quotaAvailable === null) {
    console.error('[coach] Could not verify account quota:', quotaError?.code ?? 'empty response');
    return NextResponse.json({ error: 'Nerti is temporarily unavailable. Please try again later.' }, { status: 503 });
  }
  if (!quotaAvailable) {
    return NextResponse.json(
      { error: 'You have reached Nerti’s usage limit. Please try again later.' },
      { status: 429 },
    );
  }

  const input = parsed.data.messages
    .map(({ role, content }) => `${role === 'user' ? 'Learner' : 'Nerti'}: ${content}`)
    .join('\n\n');
  const ai = new GoogleGenAI({ apiKey });

  try {
    const interaction = await ai.interactions.create({
      model: process.env.GEMINI_MODEL ?? 'gemini-4-hydrogen',
      input,
      system_instruction: 'You are Nerti, a supportive web-development learning coach. Help the learner understand concepts using clear explanations, questions, and hints. Do not simply give away exercise answers unless the learner asks for a direct explanation.',
      store: false,
    });
    const message = interaction.output_text?.trim();

    if (!message) {
      console.error('Gemini coach returned an empty response.');
      return NextResponse.json({ error: 'Nerti could not create a reply. Please try again.' }, { status: 502 });
    }

    return NextResponse.json({ message });
  } catch (error) {
    console.error('Gemini coach request failed:', error instanceof Error ? error.name : 'Unknown error');
    return NextResponse.json({ error: 'Nerti could not respond right now. Please try again.' }, { status: 502 });
  }
}
