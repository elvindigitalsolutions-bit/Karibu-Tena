// All settings come from Vercel environment variables (see .env.example).
// The site still works without them: tracking and emails simply switch off.
const env = import.meta.env

export const config = {
  supabaseUrl: env.VITE_SUPABASE_URL || '',
  supabaseAnonKey: env.VITE_SUPABASE_ANON_KEY || '',
  web3formsKey: env.VITE_WEB3FORMS_KEY || '',
  whatsappNumber: (env.VITE_WHATSAPP_NUMBER || '').replace(/\D/g, ''),
  adminEmail: (env.VITE_ADMIN_EMAIL || 'saruni@gmail.com').toLowerCase(),
  brand: env.VITE_BRAND_NAME || 'Karibu Tena',
}

export const hasSupabase = Boolean(config.supabaseUrl && config.supabaseAnonKey)
