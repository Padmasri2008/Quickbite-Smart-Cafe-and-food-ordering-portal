import { createClient } from
"https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const supabaseUrl = "https://kiyeorlypkjwonzuxdsu.supabase.co";
const supabaseKey = "sb_publishable_1iVKLm4zG-AO1Mfqx_pDaw_4PgSMf_h";

export const supabase = createClient(
    supabaseUrl,
    supabaseKey
);
