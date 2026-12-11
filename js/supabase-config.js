import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const supabaseUrl = 'https://gvvtmplivqdukzdqsdcx.supabase.co';
const supabaseKey = 'sb_publishable_kENJ_jvlJRpaqx-KRaDgOQ_cML0HJy4'; // <- AQUÍ VA TU LLAVE REAL

export const supabase = createClient(supabaseUrl, supabaseKey);