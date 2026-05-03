import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://uhjozgmqmacayjypribi.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVoam96Z21xbWFjYXlqeXByaWJpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzc3NTQxNDMsImV4cCI6MjA5MzMzMDE0M30.L6Eu7FsFXC4kFA6I7efmHeYwTLMHOQdWDMKQzeHYZZU';

// Check if we are using placeholder values
export const isSupabaseConfigured = 
  supabaseUrl && 
  supabaseAnonKey && 
  !supabaseUrl.includes('your-project.supabase.co') &&
  !supabaseAnonKey.includes('your-anon-key');

if (!isSupabaseConfigured) {
  console.warn(
    'Supabase configuration is missing or using placeholders. ' +
    'Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your environment variables.'
  );
}

export const supabase = createClient(
  supabaseUrl || 'https://placeholder-project.supabase.co', 
  supabaseAnonKey || 'placeholder-key'
);