import { supabase } from './supabase'

// --- Who is visiting -------------------------------------------------------
// A random id per browser tab session, so one visitor's steps can be joined up.
function sessionId() {
  let id = sessionStorage.getItem('cs_session')
  if (!id) {
    id = (crypto.randomUUID && crypto.randomUUID()) || String(Date.now()) + Math.random()
    sessionStorage.setItem('cs_session', id)
  }
  return id
}

// The optional restaurant tag from links like /r/topline or /?r=topline. Kept for the whole visit.
// Also accepts the short form /r/topline, which is what goes in outreach messages.
export function getRef() {
  const m = window.location.pathname.match(/^\/r\/([^/?#]+)/)
  const fromUrl = (m && decodeURIComponent(m[1])) || new URLSearchParams(window.location.search).get('r')
  if (fromUrl) {
    const clean = fromUrl.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 40)
    sessionStorage.setItem('cs_ref', clean)
    return clean
  }
  return sessionStorage.getItem('cs_ref') || null
}

// When you sign in to /admin on this browser, your own clicks stop being counted.
export function isAdminBrowser() {
  return localStorage.getItem('cs_admin') === '1'
}
export function markAdminBrowser() {
  localStorage.setItem('cs_admin', '1')
}

// --- Saving events ---------------------------------------------------------
// Fire-and-forget: tracking must never break the page.
export async function track(event, data = {}) {
  if (!supabase || isAdminBrowser()) return
  try {
    await supabase.from('events').insert({
      session_id: sessionId(),
      ref: getRef(),
      event,
      path: window.location.pathname,
      data,
    })
  } catch (e) {
    // ignore: offline or not configured
  }
}

export { sessionId }
