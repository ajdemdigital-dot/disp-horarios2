import { createClient } from '@supabase/supabase-js';

// En producción (Netlify), estas variables vendrán de process.env (inyectadas por Vite)
// Si no existen (desarrollo local sin env), usa fallback para evitar crash inmediato, 
// pero idealmente deben estar configuradas en .env local.

// Fix: Cast import.meta to any to access env property without type errors
const supabaseUrl = (import.meta as any).env.VITE_SUPABASE_URL || 'https://kttanwcohqvwmligvesw.supabase.co';
const supabaseAnonKey = (import.meta as any).env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt0dGFud2NvaHF2d21saWd2ZXN3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjM1MzczNDEsImV4cCI6MjA3OTExMzM0MX0.2_y4zz5hk5Frtl4n2NXixz5KB0GEelGbpgmw8a4r71M';

if (!supabaseUrl || !supabaseAnonKey) {
    console.error("Error crítico: Credenciales de Supabase no definidas.");
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);