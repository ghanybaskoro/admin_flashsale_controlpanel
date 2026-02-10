import { createClient } from '@supabase/supabase-js';

// Pastikan file .env.local sudah dibuat dan diisi
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// PENTING: Harus ada kata 'export' di sini agar bisa dipanggil file lain
export const supabase = createClient(supabaseUrl, supabaseKey);