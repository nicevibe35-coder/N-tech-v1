'use client';
import { createBrowserClient } from '@supabase/ssr';
import { supabaseConfig } from '../config';

// Browser client. Uses the public anon key only. Row Level Security protects the data.
export function createSupabaseBrowserClient() {
  return createBrowserClient(supabaseConfig.url(), supabaseConfig.anonKey());
}
