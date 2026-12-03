import React, { useMemo, useRef, useState } from 'react'
import Link from '../components/Link'
import { track, getRef, sessionId } from '../lib/track'
import { supabase } from '../lib/supabase'
import { config } from '../lib/config'

// ---------------------------------------------------------------------------
// Questions. Follow-ups only appear for the pains the owner picks.
// ---------------------------------------------------------------------------
const PAINS = [
  { id: 'slow', label: 'Slow hours, empty tables' },
  { id: 'return', label: 'Guests come once and never return' },
  { id: 'leak', label: "Sales and cash don't always match" },
  { id: 'waste', label: 'Food thrown away at night' },
  { id: 'delivery', label: 'Delivery app commissions' },
  { id: 'costs', label: "Not sure which dishes make profit" },
]

const FOLLOW_UPS = {
  slow: { q: 'When is it slowest?', key: 'slow', options: ['10am to 12', '2pm to 5pm', 'After 8pm', 'Mondays and Tuesdays', 'Varies'] },
  return: { q: 'How do you keep in touch with past guests today?', key: 'touch', options: ["We don't", 'WhatsApp, by hand', 'Loyalty cards', 'Only social media'] },
  leak: { q: "How often don't sales and cash match?", key: 'leakFreq', options: ['About once a month', 'About once a week', 'Almost every day', 'Not sure'] },
  waste: { q: 'On a normal night, how many plates get thrown away?', key: 'waste', options: ['Under 5', '5 to 15', 'More than 15', 'Not sure'] },
  delivery: { q: 'Roughly what share of sales comes from delivery apps?', key: 'delivery', options: ['Under 10%', '10% to 30%', 'Over 30%'] },
  costs: { q: 'Do you know the cost per plate of your top dishes?', key: 'costKnown', options: ['Yes, for all', 'For some', 'No'] },
}

const GUESTS = { 'Under 100': 70, '100 to 300': 180, 'Over 300': 380 }
const BILLS = { 'Under KES 300': 250, 'KES 300 to 700': 480, 'KES 700 to 1,500': 1000, 'Over KES 1,500': 1800 }
const WASTE = { 'Under 5': 3, '5 to 15': 10, 'More than 15': 20 }
const LEAKS = { 'About once a month': 1, 'About once a week': 4, 'Almost every day': 22 }

// Rounded to the nearest 100 shillings
const kes = (n) => `KES ${(Math.round(n / 100) * 100).toLocaleString('en-US')}`

// Rough, clearly-labelled estimates from the owner's own answers
function buildReport(a) {
  const guests = GUESTS[a.guests] || 150
  const bill = BILLS[a.bill] || 450
  const items = []
  if (a.pains.includes('return')) {
    const extra = guests * 30 * 0.4 * 0.1 * bill
    items.push({ id: 'return', title: 'Guests who never return', value: extra, text: `If 1 in 10 first-time guests came back just once more, that's about ${kes(extra)} more sales a month.`, demo: 'Points and win-back offers' })
  }
  if (a.pains.includes('slow')) {
    const extra = 5 * bill * 22
    items.push({ id: 'slow', title: `Slow time: ${a.slow || 'quiet hours'}`, value: extra, text: `Filling 5 more tables in that slot each weekday is worth about ${kes(extra)} a month.`, demo: 'Busiest-hours heatmap and timed offers' })
  }
  if (a.pains.includes('waste')) {
    const plates = WASTE[a.waste]
    const extra = plates ? plates * bill * 0.35 * 30 : 0
    items.push({ id: 'waste', title: 'Food thrown away', value: extra, text: plates ? `At about ${plates} plates a night, you're binning around ${kes(extra)} of ingredients a month.` : "Most places don't know this number. The kitchen's \"plates left\" button measures it from day one.", demo: 'Leftovers offer at 7:30pm' })
  }
  if (a.pains.includes('leak')) {
    const n = LEAKS[a.leakFreq]
    const extra = n ? n * bill : 0
    items.push({ id: 'leak', title: "Sales and cash don't match", value: extra, text: n ? `If each mismatch is just one bill, that's at least ${kes(extra)} a month you can't account for.` : 'A nightly check of orders against till and M-Pesa shows the gap the same day.', demo: 'Daily sales check' })
  }
  if (a.pains.includes('delivery')) {
    items.push({ id: 'delivery', title: 'Delivery app commissions', value: 0, text: 'Every regular you bring back to order direct is an order with no commission. You own the guest list, not the app.', demo: 'Your own guest list' })
  }
  if (a.pains.includes('costs')) {
    items.push({ id: 'costs', title: 'Profit per dish', value: 0, text: a.costKnown === 'Yes, for all' ? 'Good: we would load your costs and flag any offer that would sell below cost.' : 'Start with your top 5 dishes. Popular dishes with thin margins are where a small price change pays most.', demo: 'Profit per plate on every dish' })
  }
  const total = items.reduce((s, i) => s + i.value, 0)
  return { items, total, guests, bill }
}

export default function Check() {
  const [a, setA] = useState({ restaurant: '', area: '', type: '', pains: [], guests: '', bill: '', pos: '', role: '' })
  const [i, setI] = useState(0)
  const [form, setForm] = useState({ name: '', phone: '', email: '', consent: false })
  const [status, setStatus] = useState('idle') // idle | saving | done | error
  const started = useRef(false)

  const set = (key, value) => {
    if (!started.current) { started.current = true; track('check_start') }
    setA((s) => ({ ...s, [key]: value }))
  }
  const togglePain = (id) => set('pains', a.pains.includes(id) ? a.pains.filter((p) => p !== id) : [...a.pains, id])

  // The list of steps depends on the answers so far
  const steps = useMemo(() => {
    const s = ['who', 'type', 'pains']
    PAINS.forEach((p) => { if (a.pains.includes(p.id)) s.push('f_' + p.id) })
    s.push('size', 'pos', 'report', 'join')
    return s
  }, [a.pains])

  const step = steps[Math.min(i, steps.length - 1)]
  const report = useMemo(() => buildReport(a), [a])

  const canNext = {
    who: a.restaurant.trim().length > 1,
    type: !!a.type,
    pains: a.pains.length > 0,
    size: !!a.guests && !!a.bill,
    pos: !!a.pos && !!a.role,
  }
  const ok = step.startsWith('f_') ? !!a[FOLLOW_UPS[step.slice(2)].key] : canNext[step] ?? true

  function next() {
    const n = Math.min(i + 1, steps.length - 1)
    setI(n)
    track('check_step', { step: steps[n] })
    if (steps[n] === 'report') track('check_complete', { pains: a.pains })
    window.scrollTo(0, 0)
  }
  const back = () => setI(Math.max(0, i - 1))

  async function submit(e) {
    e.preventDefault()
    if (!form.consent || !form.phone.trim()) return
    setStatus('saving')
    const summary = {
      restaurant: a.restaurant, area: a.area, type: a.type, role: a.role,
      pains: a.pains.map((p) => PAINS.find((x) => x.id === p)?.label),
      answers: a,
      estimate_monthly_kes: Math.round(report.total),
    }
    let saved = false
    try {
      if (supabase) {
        const { error } = await supabase.from('leads').insert({
          session_id: sessionId(), ref: getRef(), restaurant: a.restaurant, area: a.area,
          contact_name: form.name, role: a.role, phone: form.phone, email: form.email, consent: form.consent,
          answers: a, estimate: { total: Math.round(report.total), items: report.items.map((x) => ({ id: x.id, value: Math.round(x.value) })) },
        })
        saved = !error
      }
      if (config.web3formsKey) {
        const res = await fetch('https://api.web3forms.com/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            access_key: config.web3formsKey,
            subject: `New waitlist: ${a.restaurant} (${a.area || 'no area'})`,
            from_name: `${config.brand} leak check`,
            name: form.name, phone: form.phone, email: form.email || 'not given',
            restaurant: a.restaurant, area: a.area, type: a.type, role: a.role,
            pains: summary.pains.join(', '), estimate: `KES ${Math.round(report.total).toLocaleString()} a month`,
            tag: getRef() || 'none', details: JSON.stringify(a),
          }),
        })
        saved = saved || res.ok
      }
      if (!supabase && !config.web3formsKey) saved = true // demo mode with nothing configured
      track('waitlist_submit', { pains: a.pains })
      setStatus(saved ? 'done' : 'error')
    } catch (err) {
      setStatus('error')
    }
  }

  const waText = encodeURIComponent(
    `Hi Elvin, I'm ${form.name || '...'} from ${a.restaurant}${a.area ? ' (' + a.area + ')' : ''}. ` +
    `I did the leak check. Our biggest issues: ${a.pains.map((p) => PAINS.find((x) => x.id === p)?.label.toLowerCase()).join(', ')}. ` +
    `I'd like a founding partner spot.`
  )
  const waLink = config.whatsappNumber ? `https://wa.me/${config.whatsappNumber}?text=${waText}` : null

  const progress = Math.round((Math.min(i, steps.length - 2) / (steps.length - 2)) * 100)

  return (
    <section className="wrap check">
      {step !== 'join' && step !== 'report' && (
        <>
          <p className="eyebrow">Free leak check · about 2 minutes</p>
          <div className="progress" aria-label={`Progress ${progress}%`}><div style={{ width: `${progress}%` }} /></div>
        </>
      )}

      {step === 'who' && (
        <>
          <h1 className="q-title">Which restaurant is this for?</h1>
          <p className="muted">So your report talks about your place.</p>
          <div className="field"><label htmlFor="r">Restaurant name</label><input id="r" value={a.restaurant} onChange={(e) => set('restaurant', e.target.value)} autoComplete="organization" /></div>
          <div className="field"><label htmlFor="ar">Area (optional)</label><input id="ar" value={a.area} placeholder="e.g. CBD, Moi Avenue" onChange={(e) => set('area', e.target.value)} /></div>
        </>
      )}

      {step === 'type' && (
        <Choice title={`What kind of place is ${a.restaurant || 'it'}?`} value={a.type} onPick={(v) => set('type', v)}
          options={['Cafe or tea room', 'Fast food', 'Sit-down restaurant', 'Hotel restaurant', 'Bar and grill']} />
      )}

      {step === 'pains' && (
        <>
          <h1 className="q-title">What costs you most right now?</h1>
          <p className="muted">Pick all that apply. We'll only ask about these.</p>
          <div className="options">
            {PAINS.map((p) => (
              <button key={p.id} className="option" aria-pressed={a.pains.includes(p.id)} onClick={() => togglePain(p.id)}>
                <span className="box" aria-hidden="true" />{p.label}
              </button>
            ))}
          </div>
        </>
      )}

      {step.startsWith('f_') && (() => {
        const f = FOLLOW_UPS[step.slice(2)]
        return <Choice title={f.q} value={a[f.key]} onPick={(v) => set(f.key, v)} options={f.options} />
      })()}

      {step === 'size' && (
        <>
          <h1 className="q-title">Roughly how busy are you?</h1>
          <p className="muted">Ballpark is fine. It only sizes your report.</p>
          <h3 style={{ marginTop: '1.25rem' }}>Guests on a normal day</h3>
          <Options value={a.guests} onPick={(v) => set('guests', v)} options={Object.keys(GUESTS)} />
          <h3>Average bill per guest</h3>
          <Options value={a.bill} onPick={(v) => set('bill', v)} options={Object.keys(BILLS)} />
        </>
      )}

      {step === 'pos' && (
        <>
          <h1 className="q-title">Two last quick ones</h1>
          <h3 style={{ marginTop: '1.25rem' }}>How do you record orders today?</h3>
          <Options value={a.pos} onPick={(v) => set('pos', v)} options={['Paper and memory', 'POS or eTIMS machine', 'An app or tablet', 'Mix of these']} />
          <h3>Your role</h3>
          <Options value={a.role} onPick={(v) => set('role', v)} options={['Owner', 'Manager', 'Staff']} />
        </>
      )}

      {step === 'report' && (
        <>
          <p className="eyebrow">Your leak report · {a.restaurant}</p>
          <h1 className="q-title">
            {report.total > 0
              ? <>Up to {kes(report.total)} a month you could win back</>
              : <>Here's where {a.restaurant} can win</>}
          </h1>
          <p className="muted small">Rough estimates from your own answers ({a.guests} guests a day, {a.bill} average bill). Real numbers come from the system once it's running.</p>
          {report.items.map((it) => (
            <div className="report-item" key={it.id}>
              <h3 style={{ marginBottom: '.2rem' }}>{it.title}</h3>
              {it.value > 0 && <div className="kes">{kes(it.value)} / month</div>}
              <p style={{ margin: '.2rem 0' }}>{it.text}</p>
              <p className="small muted" style={{ margin: 0 }}>Fix in the demo: {it.demo}</p>
            </div>
          ))}
          {a.pos === 'POS or eTIMS machine' && (
            <p className="small muted">You already use a POS: we'd read its daily sales file so staff never type orders twice.</p>
          )}
          <div className="nav-row">
            <Link to="/demo" className="link-btn">See these screens in the demo</Link>
            <button className="btn accent" onClick={next}>Claim a free founding spot</button>
          </div>
        </>
      )}

      {step === 'join' && status !== 'done' && (
        <form onSubmit={submit} noValidate>
          <p className="eyebrow">Founding partners · first wave of 10</p>
          <h1 className="q-title">{config.freeMonths} months free for {a.restaurant}</h1>
          <p className="muted">Leave your details and Elvin will contact you within 48 hours to set up a time.</p>
          <div className="field"><label htmlFor="n">Your name</label><input id="n" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoComplete="name" /></div>
          <div className="field"><label htmlFor="p">WhatsApp number</label><input id="p" type="tel" inputMode="tel" required value={form.phone} placeholder="07XX XXX XXX" onChange={(e) => setForm({ ...form, phone: e.target.value })} autoComplete="tel" /></div>
          <div className="field"><label htmlFor="e">Email (optional)</label><input id="e" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} autoComplete="email" /></div>
          <label className="consent">
            <input type="checkbox" checked={form.consent} onChange={(e) => setForm({ ...form, consent: e.target.checked })} />
            <span>Contact me about the free pilot and keep my answers for that. I can ask for them to be deleted any time.</span>
          </label>
          {status === 'error' && <p className="error" role="alert">That didn't send. Check your connection and try again, or use WhatsApp below.</p>}
          <div className="nav-row">
            <button type="button" className="link-btn" onClick={back}>Back</button>
            <button type="submit" className="btn accent" disabled={!form.consent || !form.phone.trim() || status === 'saving'}>
              {status === 'saving' ? 'Sending...' : 'Join the waitlist'}
            </button>
          </div>
          {waLink && (
            <p className="small muted" style={{ marginTop: '1.5rem' }}>
              Prefer WhatsApp? <a href={waLink} target="_blank" rel="noreferrer" onClick={() => track('whatsapp_click', { where: 'join' })}>Message Elvin directly</a>
            </p>
          )}
        </form>
      )}

      {step === 'join' && status === 'done' && (
        <div role="status">
          <p className="eyebrow">You're on the list</p>
          <h1 className="q-title">Asante, {form.name || 'karibu'}. {a.restaurant} is on the founding list.</h1>
          <p>Elvin will reach out on WhatsApp within 48 hours. Want to skip the wait?</p>
          {waLink && (
            <a className="btn accent" href={waLink} target="_blank" rel="noreferrer" onClick={() => track('whatsapp_click', { where: 'done' })}>
              Send your answers on WhatsApp
            </a>
          )}
        </div>
      )}

      {!['report', 'join'].includes(step) && (
        <div className="nav-row">
          <button className="link-btn" onClick={back} disabled={i === 0} style={{ visibility: i === 0 ? 'hidden' : 'visible' }}>Back</button>
          <button className="btn accent" onClick={next} disabled={!ok}>{steps[i + 1] === 'report' ? 'See my report' : 'Next'}</button>
        </div>
      )}
    </section>
  )
}

function Options({ value, onPick, options }) {
  return (
    <div className="options" role="radiogroup">
      {options.map((o) => (
        <button key={o} type="button" className="option" role="radio" aria-checked={value === o} aria-pressed={value === o} onClick={() => onPick(o)}>
          <span className="box" style={{ borderRadius: '50%' }} aria-hidden="true" />{o}
        </button>
      ))}
    </div>
  )
}

function Choice({ title, value, onPick, options }) {
  return (
    <>
      <h1 className="q-title">{title}</h1>
      <Options value={value} onPick={onPick} options={options} />
    </>
  )
}
