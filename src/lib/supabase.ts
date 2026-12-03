import { createClient } from '@supabase/supabase-js';
import supabaseConfig from '../../supabase-config.json';

const supabaseUrl =
  (import.meta.env.VITE_SUPABASE_URL as string | undefined) || supabaseConfig.url;
const supabasePublishableKey =
  (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined) ||
  supabaseConfig.publishableKey;

export const supabase = createClient(supabaseUrl, supabasePublishableKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
});
