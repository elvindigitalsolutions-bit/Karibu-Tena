import React, { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import { config } from '../lib/config'
import { markAdminBrowser } from '../lib/track'

// Private page: only the admin Google account can sign in AND the database
// only returns rows to that account (see supabase/schema.sql).

const slug = (s) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'place'
const pct = (a, b) => (b ? Math.round((a / b) * 100) + '%' : '-')
const fmt = (d) => (d ? new Date(d).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '-')
const linkFor = (tag) => `${window.location.origin}/r/${tag}`
// 90-second video page for cold emails and first messages; the full video is one tap away on it.
const shortFor = (tag) => `${window.location.origin}/watch?r=${tag}`
const first = (name) => (name || '').trim().split(/\s+/)[0] || ''

export const STAGES = ['To contact', 'Front desk reached', 'Got decision maker', 'Sent', 'Replied', 'Meeting booked', 'Joined', 'Not now']

// Message templates. Short, personal, no hard sell. Send one at a time, never as a blast.
export function templates(r) {
  const link = shortFor(r.tag)
  const who = first(r.decision_maker)
  return [
    {
      key: 'forward',
      label: '1. To the business number (asks them to forward)',
      text: `Hello ${r.restaurant} team. Kindly forward this to the owner or manager.\n\n` +
        `Hi, I'm Elvin Saruni, a marketer here in Nairobi. We've built Karibu Tena: one QR code on your tables that lets guests order, collect points and come back, and shows you who your regulars are and why sales go up or down.\n\n` +
        `Here's a 90-second video for ${r.restaurant} (the full version is on the same page):\n${link}\n\n` +
        `The first 10 restaurants get every feature free for ${config.freeMonths} months. Asante!`,
    },
    {
      key: 'owner',
      label: '2. To the owner or manager directly',
      text: `Hi ${who || 'there'}, this is Elvin Saruni. Your team at ${r.restaurant} shared your contact.\n\n` +
        `I help Nairobi restaurants bring one-time guests back, using one QR code on the table. No app, no machines.\n\n` +
        `I made a 90-second video showing exactly how it works:\n${link}\n\n` +
        `We're taking our first 10 restaurants free for ${config.freeMonths} months, every feature, in return for honest feedback. Could I show you on your phone in 10 minutes this week?`,
    },
    {
      key: 'f1',
      label: '3. Follow-up after 3 days',
      text: `Hi ${who || 'there'}, Elvin again. Did the video come through okay? Happy to pass by ${r.restaurant} any afternoon this week and show you in 10 minutes.`,
    },
    {
      key: 'f2',
      label: '4. Follow-up after 7 days (value, no pressure)',
      text: `Hi ${who || 'there'}, one quick thing that might help ${r.restaurant}: there's a free 2-minute check that shows where a restaurant loses customers and money (slow hours, guests who don't return, food thrown away). No sign-up needed to see the result:\n${window.location.origin}/check?r=${r.tag}`,
    },
    {
      key: 'f3',
      label: '5. Last message (closes the loop)',
      text: `Hi ${who || 'there'}, I won't keep messaging. If bringing regulars back ever becomes a priority for ${r.restaurant}, the free pilot spots go to the waitlist first:\n${link}\nAll the best with the business!`,
    },
    {
      key: 'email',
      label: '6. Cold email (paste into Gmail; add the video picture from /email/karibu-tena-video.jpg and link it)',
      text: `Subject: ${r.restaurant}: the regulars who stopped coming\n\n` +
        `Hi ${who || 'there'},\n\n` +
        `That customer who used to come every Friday and then just stopped? Most owners never find out who, or why.\n\n` +
        `I'm Elvin Saruni from Elvin Digital Solutions in Nairobi. We built Karibu Tena: one QR code on your tables that remembers your guests and invites the quiet ones back, with offers you approve. You own your customer list; only you can download it.\n\n` +
        `Here's a 90-second video for ${r.restaurant}:\n${link}\n(The full 10-minute video is on the same page.)\n\n` +
        `The first 10 Nairobi restaurants get every feature free for ${config.freeMonths} months, no card, no contract. Could I show you on your phone in 10 minutes this week?\n\n` +
        `Elvin Saruni\nElvin Digital Solutions · elvinsaruni.com`,
    },
  ]
}

// Reads a CSV export (Apify Google Maps scraper, Google Sheets, Excel "CSV UTF-8").
function parseCsv(text) {
  const rows = []; let row = []; let cell = ''; let q = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++ }
      else if (c === '"') q = false
      else cell += c
    } else if (c === '"') q = true
    else if (c === ',') { row.push(cell); cell = '' }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++
      row.push(cell); rows.push(row); row = []; cell = ''
    } else cell += c
  }
  if (cell || row.length) { row.push(cell); rows.push(row) }
  const [head, ...body] = rows.filter((r) => r.some((x) => x.trim()))
  if (!head) return []
  const keys = head.map((h) => h.trim().toLowerCase())
  const pick = (r, names) => { for (const n of names) { const i = keys.indexOf(n); if (i >= 0 && r[i]) return r[i].trim() } return '' }
  return body.map((r) => ({
    restaurant: pick(r, ['title', 'name', 'restaurant', 'business name']),
    biz_phone: pick(r, ['phone', 'phoneunformatted', 'phone number', 'business phone']),
    area: pick(r, ['neighborhood', 'area', 'city', 'address', 'street']),
    maps_url: pick(r, ['url', 'maps url', 'google maps url', 'link']),
    rating: parseFloat(pick(r, ['totalscore', 'rating', 'stars'])) || null,
    reviews: parseInt(pick(r, ['reviewscount', 'reviews', 'review count']).replace(/[^0-9]/g, ''), 10) || null,
  })).filter((x) => x.restaurant)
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
  const isAdmin = Boolean(email) && config.adminEmails.includes(email)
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
  const [filter, setFilter] = useState('all')
  const [open, setOpen] = useState(null)
  const [err, setErr] = useState('')

  async function load() {
    setErr('')
    const since = range === 'all' ? '1970-01-01' : new Date(Date.now() - Number(range) * 864e5).toISOString()
    const [e, l, o] = await Promise.all([
      supabase.from('events').select('session_id, ref, event, created_at, data').gte('created_at', since).order('created_at', { ascending: false }).limit(20000),
      supabase.from('leads').select('*').gte('created_at', since).order('created_at', { ascending: false }),
      supabase.from('outreach').select('*').order('created_at', { ascending: false }).limit(2000),
    ])
    if (e.error || l.error || o.error) setErr((e.error || l.error || o.error).message)
    setEvents(e.data || []); setLeads(l.data || []); setOutreach(o.data || [])
  }
  useEffect(() => { load() }, [range])

  // Funnel: distinct visitors (sessions) at each step
  const funnel = useMemo(() => {
    const by = (name, test) => new Set(events.filter((x) => x.event === name && (!test || test(x))).map((x) => x.session_id)).size
    const sent = outreach.filter((o) => o.sent_at).length
    const opened = by('page_view')
    const played = by('video_play')
    const half = by('video_progress', (x) => (x.data?.pct || 0) >= 50)
    const started = by('check_start')
    const report = by('check_complete')
    const joined = leads.length
    return [
      { label: 'Messages sent', n: sent, note: 'marked sent' },
      { label: 'Opened the site', n: opened, note: pct(opened, sent) + ' of sent' },
      { label: 'Pressed play', n: played, note: pct(played, opened) + ' of opened' },
      { label: 'Watched half+', n: half, note: pct(half, played) + ' of played' },
      { label: 'Started the check', n: started, note: pct(started, opened) + ' of opened' },
      { label: 'Reached the report', n: report, note: pct(report, started) + ' of started' },
      { label: 'Joined the waitlist', n: joined, note: pct(joined, opened) + ' of opened' },
    ]
  }, [events, leads, outreach])
  const top = Math.max(1, ...funnel.map((f) => f.n))

  // One row per restaurant, with what their personal link has done
  const rows = useMemo(() => {
    const list = outreach.map((o) => {
      const ev = events.filter((x) => x.ref === o.tag)
      const opens = ev.filter((x) => x.event === 'page_view')
      const watched = Math.max(0, ...ev.filter((x) => x.event === 'video_progress').map((x) => x.data?.pct || 0))
      const joined = leads.some((l) => l.ref === o.tag)
      const last = ev.length ? ev[0].created_at : null
      return {
        ...o, joined, watched, last,
        firstOpen: opens.length ? opens[opens.length - 1].created_at : null,
        visits: new Set(opens.map((x) => x.session_id)).size,
        played: ev.some((x) => x.event === 'video_play'),
        started: ev.some((x) => x.event === 'check_start'),
        hot: !joined && (watched >= 50 || ev.some((x) => x.event === 'check_complete')),
      }
    })
    const keep = {
      all: () => true,
      hot: (r) => r.hot,
      todo: (r) => !r.sent_at,
      opened: (r) => r.visits > 0,
      joined: (r) => r.joined,
    }[filter]
    return list.filter(keep).sort((a, b) => (b.hot - a.hot) || ((b.last || '') > (a.last || '') ? 1 : -1))
  }, [outreach, events, leads, filter])

  const stageCounts = useMemo(() => STAGES.map((s) => [s, outreach.filter((o) => (o.stage || 'To contact') === s).length]), [outreach])

  function exportCsv() {
    const cols = ['created_at', 'restaurant', 'area', 'contact_name', 'role', 'phone', 'email', 'ref', 'consent']
    const esc = (v) => {
      let s = v == null ? '' : String(v)
      if (/^[=+\-@]/.test(s)) s = "'" + s // stop spreadsheet formulas
      return '"' + s.replace(/"/g, '""') + '"'
    }
    const body = leads.map((l) => [...cols.map((c) => esc(l[c])), esc((l.answers?.pains || []).join('; ')), esc(l.estimate?.total)].join(','))
    const csv = [...cols, 'pains', 'estimate_kes'].join(',') + '\n' + body.join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    a.download = `waitlist-${new Date().toISOString().slice(0, 10)}.csv`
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
      {err && <p className="error">{err} {/column/.test(err) && '(Run the latest supabase/schema.sql once, it adds the new outreach columns.)'}</p>}

      <div className="card">
        <h3>Funnel</h3>
        {funnel.map((f) => (
          <div className="funnel-step" key={f.label}>
            <span>{f.label}</span>
            <div className="bar" style={{ width: `${(f.n / top) * 100}%` }} aria-hidden="true" />
            <span><b>{f.n}</b> <span className="muted small">{f.note}</span></span>
          </div>
        ))}
        <p className="muted small" style={{ marginTop: '.75rem' }}>
          Pipeline: {stageCounts.filter(([, n]) => n).map(([s, n]) => `${s} ${n}`).join(' · ') || 'empty'}
        </p>
      </div>

      <div className="grid-2" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1rem', marginTop: '1rem' }}>
        <NewOutreach onAdded={load} existing={outreach} />
        <ImportCsv onAdded={load} existing={outreach} />
      </div>

      <div className="card" style={{ marginTop: '1rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <h3 style={{ margin: 0 }}>Restaurants ({rows.length})</h3>
          <select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Show">
            <option value="all">All</option>
            <option value="hot">Hot: watched half or got a report, not joined</option>
            <option value="todo">Not sent yet</option>
            <option value="opened">Opened their link</option>
            <option value="joined">Joined</option>
          </select>
        </div>
        <p className="muted small">Each restaurant has its own link. When anyone opens it, the row below shows it, including how much of the video they watched. Hot rows are worth a phone call today.</p>
        <div className="tablewrap">
          <table>
            <thead><tr><th>Restaurant</th><th>Decision maker</th><th>Stage</th><th>Sent</th><th>Opened</th><th>Video</th><th>Check</th><th>Joined</th><th></th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <React.Fragment key={r.id}>
                  <tr className={r.hot ? 'hot' : ''}>
                    <td>{r.restaurant}<div className="muted small">{[r.area, r.rating && `${r.rating}★ (${r.reviews || 0})`, r.biz_phone].filter(Boolean).join(' · ')}</div></td>
                    <td>{r.decision_maker || <span className="muted">-</span>}<div className="muted small">{[r.dm_role, r.dm_phone].filter(Boolean).join(' · ')}</div></td>
                    <td><StageSelect row={r} onDone={load} /></td>
                    <td>{r.sent_at ? fmt(r.sent_at) : <MarkSent id={r.id} onDone={load} />}</td>
                    <td>{r.firstOpen ? <>{fmt(r.firstOpen)}<div className="muted small">{r.visits} visit{r.visits === 1 ? '' : 's'}</div></> : '-'}</td>
                    <td><span className="watch">{r.watched ? `${r.watched}%` : r.played ? 'played' : '-'}</span></td>
                    <td>{r.started ? 'Started' : '-'}</td>
                    <td>{r.joined ? 'Yes' : '-'}</td>
                    <td><button className="btn small ghost" onClick={() => setOpen(open === r.id ? null : r.id)}>{open === r.id ? 'Close' : 'Open'}</button></td>
                  </tr>
                  {open === r.id && <tr><td colSpan="9"><RowPanel row={r} onSaved={load} /></td></tr>}
                </React.Fragment>
              ))}
              {rows.length === 0 && <tr><td colSpan="9" className="muted">Nothing here yet. Add one restaurant or import your list above.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card" style={{ marginTop: '1rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          <h3 style={{ margin: 0 }}>Waitlist ({leads.length})</h3>
          <button className="btn small ghost" onClick={exportCsv} disabled={!leads.length}>Download CSV</button>
        </div>
        <p className="muted small">Every finished leak check lands here, is emailed to you by Web3Forms, and the owner can tap WhatsApp to reach you directly.</p>
        <div className="tablewrap">
          <table>
            <thead><tr><th>When</th><th>Restaurant</th><th>Contact</th><th>Pains</th><th>Estimate</th><th>Link</th></tr></thead>
            <tbody>
              {leads.map((l) => (
                <tr key={l.id}>
                  <td>{fmt(l.created_at)}</td>
                  <td>{l.restaurant}<div className="muted small">{l.area} · {l.answers?.type}</div></td>
                  <td>{l.contact_name} ({l.role})<div className="muted small">{l.phone} {l.email}</div></td>
                  <td className="small">{(l.answers?.pains || []).join(', ')}</td>
                  <td>KES {(l.estimate?.total || 0).toLocaleString()}</td>
                  <td>{l.ref || 'general'}</td>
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

async function uniqueTags(names, existing) {
  const taken = new Set(existing.map((o) => o.tag))
  return names.map((name) => {
    let tag = slug(name); let n = 2
    while (taken.has(tag)) tag = `${slug(name)}-${n++}`
    taken.add(tag)
    return tag
  })
}

function NewOutreach({ onAdded, existing }) {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [area, setArea] = useState('')
  const [made, setMade] = useState(null)
  const [busy, setBusy] = useState(false)

  async function add(e) {
    e.preventDefault()
    if (!name.trim()) return
    setBusy(true)
    const [tag] = await uniqueTags([name.trim()], existing)
    const row = { restaurant: name.trim(), tag, biz_phone: phone.trim() || null, area: area.trim() || null, source: 'manual' }
    const { error } = await supabase.from('outreach').insert(row)
    setBusy(false)
    if (error) { setMade({ error: error.message }); return }
    setMade({ row })
    setName(''); setPhone(''); setArea('')
    onAdded()
  }

  return (
    <div className="card">
      <h3>Add one restaurant</h3>
      <p className="muted small">Gets its own link and ready messages.</p>
      <form onSubmit={add} style={{ display: 'grid', gap: '.5rem' }}>
        <div className="field" style={{ margin: 0 }}><label htmlFor="on">Restaurant</label><input id="on" value={name} onChange={(e) => setName(e.target.value)} /></div>
        <div style={{ display: 'flex', gap: '.5rem', flexWrap: 'wrap' }}>
          <div className="field" style={{ flex: '1 1 140px', margin: 0 }}><label htmlFor="op">Business phone</label><input id="op" value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
          <div className="field" style={{ flex: '1 1 140px', margin: 0 }}><label htmlFor="oa">Area</label><input id="oa" value={area} onChange={(e) => setArea(e.target.value)} /></div>
        </div>
        <button className="btn accent" disabled={busy || !name.trim()}>Create link</button>
      </form>
      {made?.error && <p className="error">{made.error}</p>}
      {made?.row && <p style={{ marginTop: '.75rem' }}><b>{linkFor(made.row.tag)}</b> <CopyBtn text={linkFor(made.row.tag)} label="Copy link" /> <span className="muted small">Messages are under "Open" in the table.</span></p>}
    </div>
  )
}

function ImportCsv({ onAdded, existing }) {
  const [preview, setPreview] = useState([])
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  async function onFile(e) {
    const f = e.target.files?.[0]
    if (!f) return
    const list = parseCsv(await f.text())
    const have = new Set(existing.map((o) => (o.maps_url || o.restaurant).toLowerCase()))
    const fresh = list.filter((x) => !have.has((x.maps_url || x.restaurant).toLowerCase()))
    setPreview(fresh)
    setMsg(`${list.length} rows read, ${fresh.length} new (${list.length - fresh.length} already in your list).`)
  }

  async function save() {
    setBusy(true)
    const tags = await uniqueTags(preview.map((x) => x.restaurant), existing)
    const rows = preview.map((x, i) => ({ ...x, tag: tags[i], source: 'google-maps' }))
    let saved = 0
    for (let i = 0; i < rows.length; i += 200) {
      const { error } = await supabase.from('outreach').insert(rows.slice(i, i + 200))
      if (error) { setMsg(`Stopped after ${saved}: ${error.message}`); setBusy(false); onAdded(); return }
      saved += Math.min(200, rows.length - i)
    }
    setBusy(false); setPreview([]); setMsg(`Imported ${saved} restaurants, each with its own link.`)
    onAdded()
  }

  return (
    <div className="card">
      <h3>Import your list (CSV)</h3>
      <p className="muted small">Export from the Apify Google Maps scraper or a Google Sheet. Columns it understands: title/name, phone, neighborhood/area, url, totalScore/rating, reviewsCount.</p>
      <input type="file" accept=".csv,text/csv" onChange={onFile} aria-label="CSV file" />
      {msg && <p className="small" style={{ marginTop: '.5rem' }}>{msg}</p>}
      {preview.length > 0 && (
        <>
          <p className="muted small">First rows: {preview.slice(0, 3).map((x) => x.restaurant).join(', ')}…</p>
          <button className="btn accent" onClick={save} disabled={busy}>{busy ? 'Importing…' : `Import ${preview.length}`}</button>
        </>
      )}
    </div>
  )
}

function StageSelect({ row, onDone }) {
  return (
    <select className="stage" value={row.stage || 'To contact'} aria-label={`Stage for ${row.restaurant}`}
      onChange={async (e) => { await supabase.from('outreach').update({ stage: e.target.value, last_contact: new Date().toISOString() }).eq('id', row.id); onDone() }}>
      {STAGES.map((s) => <option key={s}>{s}</option>)}
    </select>
  )
}

function RowPanel({ row, onSaved }) {
  const [f, setF] = useState({ decision_maker: row.decision_maker || '', dm_role: row.dm_role || '', dm_phone: row.dm_phone || '', notes: row.notes || '' })
  const [ok, setOk] = useState('')
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  async function save(e) {
    e.preventDefault()
    const { error } = await supabase.from('outreach').update({ ...f, last_contact: new Date().toISOString() }).eq('id', row.id)
    setOk(error ? error.message : 'Saved')
    if (!error) onSaved()
  }

  const r = { ...row, ...f }
  const wa = (num, text) => {
    const d = (num || '').replace(/\D/g, '').replace(/^0/, '254')
    return d ? `https://wa.me/${d}?text=${encodeURIComponent(text)}` : null
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.25rem' }}>
      <form onSubmit={save}>
        <p className="small"><b>Link:</b> {linkFor(row.tag)} <CopyBtn text={linkFor(row.tag)} label="Copy" /></p>
        {row.maps_url && <p className="small"><a href={row.maps_url} target="_blank" rel="noreferrer">Google Maps listing</a> (owner replies to reviews often show their name)</p>}
        <div className="field"><label>Decision maker's name</label><input value={f.decision_maker} onChange={set('decision_maker')} /></div>
        <div style={{ display: 'flex', gap: '.5rem', flexWrap: 'wrap' }}>
          <div className="field" style={{ flex: '1 1 120px' }}><label>Role</label><input value={f.dm_role} onChange={set('dm_role')} placeholder="Owner, manager" /></div>
          <div className="field" style={{ flex: '1 1 140px' }}><label>Their phone</label><input value={f.dm_phone} onChange={set('dm_phone')} /></div>
        </div>
        <div className="field"><label>Notes</label><textarea rows={3} value={f.notes} onChange={set('notes')} placeholder="Who you spoke to, best time to visit, what they said" /></div>
        <button className="btn small accent">Save</button> <span className="small">{ok}</span>
      </form>
      <div>
        <p className="small muted">Send one at a time from your own WhatsApp. Edit the first line so it sounds like you.</p>
        {templates(r).map((t) => {
          const num = t.key === 'forward' ? row.biz_phone : (f.dm_phone || row.biz_phone)
          const href = wa(num, t.text)
          return (
            <details key={t.key}>
              <summary>{t.label}</summary>
              <div className="tpl">
                <textarea readOnly rows={7} value={t.text} aria-label={t.label} />
                <div style={{ display: 'flex', gap: '.5rem', flexWrap: 'wrap' }}>
                  <CopyBtn text={t.text} label="Copy" />
                  {href && <a className="btn small ghost" href={href} target="_blank" rel="noreferrer">Open in WhatsApp</a>}
                </div>
              </div>
            </details>
          )
        })}
      </div>
    </div>
  )
}

function MarkSent({ id, onDone }) {
  return (
    <button className="btn small ghost" onClick={async () => { await supabase.from('outreach').update({ sent_at: new Date().toISOString(), stage: 'Sent', last_contact: new Date().toISOString() }).eq('id', id); onDone() }}>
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
