import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://mkqjrmsarxiymayxhouo.supabase.co';
const supabaseKey = 'sb_publishable_lYrMnxHjTMEZtG6NQ36pvg_MRMUJvh4';

export const supabase = createClient(supabaseUrl, supabaseKey);