import React, { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import { config } from '../lib/config'
import { markAdminBrowser } from '../lib/track'

// Private page: only the admin Google account can sign in AND the database
// only returns rows to that account (see supabase/schema.sql).

const slug = (s) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'place'
const pct = (a, b) => (b ? Math.round((a / b) * 100) + '%' : '-')
const fmt = (d) => (d ? new Date(d).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '-')

function pitch(restaurant, link) {
  return `Hi, this is Elvin, a marketer here in Nairobi.\n\n` +
    `I'm building a free tool that helps restaurants like ${restaurant} bring one-time guests back and spot where sales leak (slow hours, unmatched cash, food thrown away).\n\n` +
    `I'm taking 10 founding restaurants for one month free. There's a 2-minute check that gives you a quick leak report:\n${link}\n\n` +
    `Would the owner or manager be open to a look?`
}

export default function Admin() {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!supabase) { setLoading(false); return }
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setLoading(false) })
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])

  const email = session?.user?.email?.toLowerCase()
  const isAdmin = email === config.adminEmail
  useEffect(() => { if (isAdmin) markAdminBrowser() }, [isAdmin])

  return (
    <div className="admin">
      <div className="wrap">
        <h1 style={{ fontSize: '1.8rem' }}>{config.brand} · funnel</h1>
        {!supabase && (
          <div className="card"><p>Supabase isn't connected yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in Vercel, run supabase/schema.sql, then reload.</p></div>
        )}
        {supabase && loading && <p className="muted">Loading...</p>}
        {supabase && !loading && !session && (
          <div className="card">
            <p>Sign in with the admin Google account to see the funnel.</p>
            <button className="btn accent" onClick={() => supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin + '/admin' } })}>
              Sign in with Google
            </button>
          </div>
        )}
        {session && !isAdmin && (
          <div className="card">
            <p>{email} doesn't have access.</p>
            <button className="btn ghost" onClick={() => supabase.auth.signOut()}>Sign out</button>
          </div>
        )}
        {session && isAdmin && <Dashboard email={email} />}
      </div>
    </div>
  )
}

function Dashboard({ email }) {
  const [events, setEvents] = useState([])
  const [leads, setLeads] = useState([])
  const [outreach, setOutreach] = useState([])
  const [range, setRange] = useState('30')
  const [err, setErr] = useState('')

  async function load() {
    setErr('')
    const since = range === 'all' ? '1970-01-01' : new Date(Date.now() - Number(range) * 864e5).toISOString()
    const [e, l, o] = await Promise.all([
      supabase.from('events').select('session_id, ref, event, created_at, data').gte('created_at', since).order('created_at', { ascending: false }).limit(10000),
      supabase.from('leads').select('*').gte('created_at', since).order('created_at', { ascending: false }),
      supabase.from('outreach').select('*').order('created_at', { ascending: false }),
    ])
    if (e.error || l.error || o.error) setErr((e.error || l.error || o.error).message)
    setEvents(e.data || []); setLeads(l.data || []); setOutreach(o.data || [])
  }
  useEffect(() => { load() }, [range])

  // Funnel: count distinct visitors (sessions) at each step
  const funnel = useMemo(() => {
    const by = (name) => new Set(events.filter((x) => x.event === name).map((x) => x.session_id)).size
    const sent = outreach.filter((o) => o.sent_at).length
    const opened = new Set(events.filter((x) => x.event === 'page_view').map((x) => x.session_id)).size
    const started = by('check_start')
    const report = by('check_complete')
    const joined = leads.length
    const wa = by('whatsapp_click')
    return [
      { label: 'Messages sent', n: sent, note: 'outreach marked sent' },
      { label: 'Opened the site', n: opened, note: pct(opened, sent) + ' of sent' },
      { label: 'Started the check', n: started, note: pct(started, opened) + ' of opened' },
      { label: 'Reached the report', n: report, note: pct(report, started) + ' of started' },
      { label: 'Joined the waitlist', n: joined, note: pct(joined, report) + ' of report' },
      { label: 'Tapped WhatsApp', n: wa, note: pct(wa, opened) + ' of opened' },
    ]
  }, [events, leads, outreach])
  const top = Math.max(1, ...funnel.map((f) => f.n))

  // Per-restaurant view for tagged links
  const perTag = useMemo(() => outreach.map((o) => {
    const ev = events.filter((x) => x.ref === o.tag)
    const has = (n) => ev.some((x) => x.event === n)
    const opens = ev.filter((x) => x.event === 'page_view')
    return {
      ...o,
      firstOpen: opens.length ? opens[opens.length - 1].created_at : null,
      visits: new Set(opens.map((x) => x.session_id)).size,
      started: has('check_start'), report: has('check_complete'),
      joined: leads.some((l) => l.ref === o.tag),
    }
  }), [outreach, events, leads])

  // Where people drop off inside the form
  const stepDrop = useMemo(() => {
    const counts = {}
    events.filter((x) => x.event === 'check_step').forEach((x) => {
      const s = x.data?.step || '?'
      counts[s] = counts[s] || new Set()
      counts[s].add(x.session_id)
    })
    return Object.entries(counts).map(([s, set]) => ({ s, n: set.size })).sort((a, b) => b.n - a.n)
  }, [events])

  function exportCsv() {
    const cols = ['created_at', 'restaurant', 'area', 'contact_name', 'role', 'phone', 'email', 'ref', 'consent']
    const esc = (v) => {
      let s = v == null ? '' : String(v)
      if (/^[=+\-@]/.test(s)) s = "'" + s // stop spreadsheet formulas
      return '"' + s.replace(/"/g, '""') + '"'
    }
    const rows = leads.map((l) => [...cols.map((c) => esc(l[c])), esc((l.answers?.pains || []).join('; ')), esc(l.estimate?.total)].join(','))
    const csv = [...cols, 'pains', 'estimate_kes'].join(',') + '\n' + rows.join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    a.download = `leads-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
  }

  return (
    <>
      <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap', margin: '1rem 0 1.5rem' }}>
        <span className="muted small">Signed in as {email}. Your own visits are not counted.</span>
        <select value={range} onChange={(e) => setRange(e.target.value)} aria-label="Date range">
          <option value="7">Last 7 days</option>
          <option value="30">Last 30 days</option>
          <option value="all">All time</option>
        </select>
        <button className="btn small ghost" onClick={load}>Refresh</button>
        <button className="btn small ghost" onClick={() => supabase.auth.signOut()}>Sign out</button>
      </div>
      {err && <p className="error">{err}</p>}

      <NewOutreach onAdded={load} existing={outreach} />

      <div className="card" style={{ marginTop: '1rem' }}>
        <h3>Funnel</h3>
        {funnel.map((f) => (
          <div className="funnel-step" key={f.label}>
            <span>{f.label}</span>
            <div className="bar" style={{ width: `${(f.n / top) * 100}%` }} aria-hidden="true" />
            <span><b>{f.n}</b> <span className="muted small">{f.note}</span></span>
          </div>
        ))}
        {stepDrop.length > 0 && (
          <p className="muted small" style={{ marginTop: '1rem' }}>
            Form steps reached: {stepDrop.map((x) => `${x.s} ${x.n}`).join(' · ')}
          </p>
        )}
      </div>

      <div className="card" style={{ marginTop: '1rem' }}>
        <h3>Restaurants you messaged</h3>
        <div className="tablewrap">
          <table>
            <thead><tr><th>Restaurant</th><th>Tag</th><th>Sent</th><th>First opened</th><th>Visits</th><th>Started</th><th>Report</th><th>Joined</th><th></th></tr></thead>
            <tbody>
              {perTag.map((r) => (
                <tr key={r.id}>
                  <td>{r.restaurant}<div className="muted small">{r.contact}</div></td>
                  <td>{r.tag}</td>
                  <td>{r.sent_at ? fmt(r.sent_at) : <MarkSent id={r.id} onDone={load} />}</td>
                  <td>{fmt(r.firstOpen)}</td>
                  <td>{r.visits}</td>
                  <td>{r.started ? 'Yes' : '-'}</td>
                  <td>{r.report ? 'Yes' : '-'}</td>
                  <td>{r.joined ? 'Yes' : '-'}</td>
                  <td><CopyBtn text={`${window.location.origin}/?r=${r.tag}`} label="Link" /></td>
                </tr>
              ))}
              {perTag.length === 0 && <tr><td colSpan="9" className="muted">No outreach yet. Add a restaurant above.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card" style={{ marginTop: '1rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          <h3 style={{ margin: 0 }}>Waitlist ({leads.length})</h3>
          <button className="btn small ghost" onClick={exportCsv} disabled={!leads.length}>Download CSV</button>
        </div>
        <div className="tablewrap">
          <table>
            <thead><tr><th>When</th><th>Restaurant</th><th>Contact</th><th>Pains</th><th>Estimate</th><th>Tag</th></tr></thead>
            <tbody>
              {leads.map((l) => (
                <tr key={l.id}>
                  <td>{fmt(l.created_at)}</td>
                  <td>{l.restaurant}<div className="muted small">{l.area} · {l.answers?.type}</div></td>
                  <td>{l.contact_name} ({l.role})<div className="muted small">{l.phone} {l.email}</div></td>
                  <td className="small">{(l.answers?.pains || []).join(', ')}</td>
                  <td>KES {(l.estimate?.total || 0).toLocaleString()}</td>
                  <td>{l.ref || '-'}</td>
                </tr>
              ))}
              {leads.length === 0 && <tr><td colSpan="6" className="muted">No sign-ups in this period.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card" style={{ marginTop: '1rem' }}>
        <h3>General link (no tag)</h3>
        <p className="muted small">For posts, groups and anyone you don't need to track by name.</p>
        <CopyBtn text={window.location.origin + '/'} label="Copy general link" />
      </div>
    </>
  )
}

function NewOutreach({ onAdded, existing }) {
  const [name, setName] = useState('')
  const [contact, setContact] = useState('')
  const [made, setMade] = useState(null)
  const [busy, setBusy] = useState(false)

  async function add(e) {
    e.preventDefault()
    if (!name.trim()) return
    setBusy(true)
    let tag = slug(name)
    const taken = new Set(existing.map((o) => o.tag))
    let n = 2
    while (taken.has(tag)) tag = `${slug(name)}-${n++}`
    const { error } = await supabase.from('outreach').insert({ restaurant: name.trim(), tag, contact: contact.trim() || null })
    setBusy(false)
    if (error) { alertless(error.message); return }
    const link = `${window.location.origin}/?r=${tag}`
    setMade({ link, message: pitch(name.trim(), link) })
    setName(''); setContact('')
    onAdded()
  }
  const alertless = (m) => setMade({ error: m })

  return (
    <div className="card">
      <h3>New outreach</h3>
      <p className="muted small">Type the restaurant's name. You get its own link and a ready message to paste into WhatsApp.</p>
      <form onSubmit={add} style={{ display: 'flex', gap: '.75rem', flexWrap: 'wrap', alignItems: 'flex-end' }}>
        <div className="field" style={{ flex: '2 1 220px', margin: 0 }}><label htmlFor="on">Restaurant</label><input id="on" value={name} onChange={(e) => setName(e.target.value)} /></div>
        <div className="field" style={{ flex: '1 1 160px', margin: 0 }}><label htmlFor="oc">Phone or contact (optional)</label><input id="oc" value={contact} onChange={(e) => setContact(e.target.value)} /></div>
        <button className="btn accent" disabled={busy || !name.trim()}>Create link</button>
      </form>
      {made?.error && <p className="error">{made.error}</p>}
      {made?.link && (
        <div style={{ marginTop: '1rem' }}>
          <p><b>{made.link}</b> <CopyBtn text={made.link} label="Copy link" /></p>
          <textarea readOnly value={made.message} rows={8} style={{ width: '100%' }} aria-label="Message to send" />
          <p><CopyBtn text={made.message} label="Copy message" /> <span className="muted small">Then press "Mark sent" in the table once you've sent it.</span></p>
        </div>
      )}
    </div>
  )
}

function MarkSent({ id, onDone }) {
  return (
    <button className="btn small ghost" onClick={async () => { await supabase.from('outreach').update({ sent_at: new Date().toISOString() }).eq('id', id); onDone() }}>
      Mark sent
    </button>
  )
}

function CopyBtn({ text, label }) {
  const [ok, setOk] = useState(false)
  return (
    <button type="button" className="btn small ghost" onClick={async () => { try { await navigator.clipboard.writeText(text); setOk(true); setTimeout(() => setOk(false), 1500) } catch (e) {} }}>
      {ok ? 'Copied' : label}
    </button>
  )
}
