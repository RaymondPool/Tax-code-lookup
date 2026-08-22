// client/src/lib/supabaseClient.js
import { createClient } from '@supabase/supabase-js';

// These go in your Vite .env file as VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
// Anon key is safe to expose in frontend code — RLS policies protect the data
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
