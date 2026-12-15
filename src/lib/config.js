// All settings come from Vercel environment variables (see .env.example).
// The site still works without them: tracking and emails simply switch off.
// Each variable is read by name, so only these exact values reach the browser.

export const config = {
  supabaseUrl: import.meta.env.VITE_SUPABASE_URL || '',
  supabaseAnonKey: import.meta.env.VITE_SUPABASE_ANON_KEY || '',
  web3formsKey: import.meta.env.VITE_WEB3FORMS_KEY || '',
  whatsappNumber: (import.meta.env.VITE_WHATSAPP_NUMBER || '').replace(/\D/g, ''),
  // Google accounts allowed into /admin. The database checks the same two (is_admin in schema.sql).
  adminEmails: ['sarunielvin@gmail.com', 'elvindigitalsolutions@gmail.com'],
  brand: import.meta.env.VITE_BRAND_NAME || 'Karibu Tena',
  // Explainer video (web copy, 720p) and its cover image.
  // Version 2 (Dec 2026) is served from this site. The old VITE_EXPLAINER_URL variable is ignored on purpose,
  // so an old value left in Vercel can't bring back the old video.
  explainerUrl: '/videos/karibu-tena-explainer.mp4',
  explainerPoster: '/videos/karibu-tena-explainer-poster.jpg',
  // Short cut for cold emails and messages: /watch
  shortUrl: '/videos/karibu-tena-short.mp4',
  shortPoster: '/videos/karibu-tena-short-poster.jpg',
  // The first 10 restaurants get every premium feature free for 6 months.
  freeMonths: 6,
}

export const hasSupabase = Boolean(config.supabaseUrl && config.supabaseAnonKey)
