import { createClient, SupabaseClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.SUPABASE_URL || '';
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY || '';

if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
  console.warn(
    '⚠️  SUPABASE_URL or SUPABASE_SERVICE_KEY not set in environment. ' +
    'Falling back to local JSON file store.'
  );
}

// Only create the client if we have credentials
let _client: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) return null;
  if (!_client) {
    _client = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
      auth: { persistSession: false }
    });
  }
  return _client;
}

export const isSupabaseEnabled = (): boolean =>
  Boolean(SUPABASE_URL && SUPABASE_SERVICE_KEY);
