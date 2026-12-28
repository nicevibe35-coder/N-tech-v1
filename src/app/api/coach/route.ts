import { GoogleGenAI } from '@google/genai';
import { NextResponse } from 'next/server';
import { coachRequestSchema } from '@/features/coach/validation';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();

  if (error || !data.user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const { data: quotaAvailable, error: quotaError } = await supabase.rpc('consume_coach_quota');
  if (quotaError || quotaAvailable === null) {
    console.error('[coach] Could not verify account quota:', quotaError ?? 'empty response');
    return NextResponse.json({ error: 'N-Tech AI is temporarily unavailable. Please try again later.' }, { status: 503 });
  }
  if (!quotaAvailable) {
    return NextResponse.json({ error: 'Quota exceeded' }, { status: 429 });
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
    return NextResponse.json({ error: 'N-Tech AI is not configured yet. Please try again later.' }, { status: 503 });
  }

  const input = parsed.data.messages
    .map(({ role, content }) => `${role === 'user' ? 'Learner' : 'N-Tech AI'}: ${content}`)
    .join('\n\n');
  const ai = new GoogleGenAI({ apiKey });

  try {
    const response = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL ?? 'gemini-2.5-flash',
      contents: input,
      config: {
        systemInstruction: 'You are the N-Tech web development coach. Help learners with the app’s HTML, CSS, and JavaScript lessons and exercises. Explain concepts clearly, use small examples, ask guiding questions, and provide hints before full solutions. Do not claim to see code or lesson context that the learner has not shared. Never ask for secrets or personal information.',
      },
    });
    const message = response.text?.trim();

    if (!message) {
      console.error('Gemini coach returned an empty response.');
      return NextResponse.json({ error: 'N-Tech AI could not create a reply. Please try again.' }, { status: 502 });
    }

    return NextResponse.json({ message });
  } catch (error) {
    const details = error !== null && typeof error === 'object' ? error : {};
    const status = 'statusCode' in details
      ? details.statusCode
      : 'status' in details
        ? details.status
        : undefined;
    const responseBody = 'body' in details ? details.body : undefined;
    console.error('[coach] Gemini request failed:', { status, body: responseBody, error });

    const errorMessage =
      process.env.NODE_ENV === 'development' && error instanceof Error
        ? error.message
        : 'N-Tech AI could not respond right now. Please try again.';
    return NextResponse.json({ error: errorMessage }, { status: 502 });
  }
}
