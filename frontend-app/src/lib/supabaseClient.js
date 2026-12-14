import { createClient } from '@supabase/supabase-js';

const metaEnv =
  typeof import.meta !== 'undefined' && import.meta.env
    ? import.meta.env
    : {};

const supabaseUrl = (
  metaEnv.VITE_SUPABASE_URL ||
  process.env.REACT_APP_SUPABASE_URL ||
  ''
).trim();

const supabaseAnonKey = (
  metaEnv.VITE_SUPABASE_ANON_KEY ||
  process.env.REACT_APP_SUPABASE_ANON_KEY ||
  ''
).trim();

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes('your-project-ref') &&
    !supabaseAnonKey.includes('your-supabase-anon-key')
);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;
