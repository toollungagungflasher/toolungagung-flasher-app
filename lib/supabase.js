import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://vmepcypqnuvnmkfbkznf.supabase.co';
const supabaseKey = 'sb_publishable_BBP_tf4vmV0wX6C10yPpKA_rPrq2geY';

export const supabase = createClient(supabaseUrl, supabaseKey);
