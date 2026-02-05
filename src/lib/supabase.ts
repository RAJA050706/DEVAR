import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const isDemoMode = !supabaseUrl || !supabaseAnonKey;

if (isDemoMode) {
    console.warn('Supabase credentials missing. Running in DEMO MODE.');
}

export const supabase = !isDemoMode
    ? createClient(supabaseUrl, supabaseAnonKey)
    : null as any;
