import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim() || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() || '';

function getSupabaseConfigurationError(): string | null {
  const missing = [
    !supabaseUrl && 'VITE_SUPABASE_URL',
    !supabaseAnonKey && 'VITE_SUPABASE_ANON_KEY',
  ].filter(Boolean);

  if (missing.length > 0) {
    return `Missing ${missing.join(' and ')}. Add the values to teamsync/.env.local and restart Vite.`;
  }
  if (
    supabaseUrl.includes('your-project-id') ||
    supabaseAnonKey.includes('your-supabase-') ||
    supabaseAnonKey.toLowerCase().includes('placeholder')
  ) {
    return 'Supabase environment values are placeholders. Replace them in teamsync/.env.local.';
  }
  if (supabaseAnonKey.startsWith('sb_secret_')) {
    return 'Do not use a Supabase secret/service-role key in the browser. Use the publishable or anon key.';
  }

  try {
    const parsedUrl = new URL(supabaseUrl);
    if (parsedUrl.protocol !== 'https:' && parsedUrl.protocol !== 'http:') {
      return 'VITE_SUPABASE_URL must use HTTP or HTTPS.';
    }
    if (parsedUrl.pathname !== '/' && parsedUrl.pathname !== '') {
      return 'VITE_SUPABASE_URL must be the project root URL; do not append /rest/v1/.';
    }
  } catch {
    return 'VITE_SUPABASE_URL must be a valid absolute URL.';
  }

  return null;
}

export const supabaseConfigurationError = getSupabaseConfigurationError();
export const isSupabaseConfigured = supabaseConfigurationError === null;

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    })
  : null;
