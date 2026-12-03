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
  // Explainer video (web copy, 720p) and its cover image. Swap in Vercel if you re-host it.
  explainerUrl: env.VITE_EXPLAINER_URL || 'https://d2ol7oe51mr4n9.cloudfront.net/user_3LdCVMnodvOLA5MdfFcGtblI877/a11735bc-10ee-4f18-9e1c-0d0cc67b60cc.mp4',
  explainerPoster: env.VITE_EXPLAINER_POSTER || 'https://d2ol7oe51mr4n9.cloudfront.net/user_3LdCVMnodvOLA5MdfFcGtblI877/b7be3b2b-b7eb-4167-8378-1f9e6d41c746.jpg',
  freeMonths: Number(env.VITE_FREE_MONTHS || 4),
}

export const hasSupabase = Boolean(config.supabaseUrl && config.supabaseAnonKey)
