import React, { useState } from 'react'
import GuestPhone from '../components/GuestPhone'
import Link from '../components/Link'
import { topDishes, heat, slipping, days } from '../lib/sampleData'
import { track } from '../lib/track'

const tabs = [
  { id: 'guest', label: 'Guest phone' },
  { id: 'owner', label: 'Owner dashboard' },
  { id: 'slipping', label: 'Guests slipping away' },
  { id: 'why', label: 'Why sales moved' },
]

export default function Demo() {
  const [tab, setTab] = useState('guest')
  const [toast, setToast] = useState('')

  function pick(id) {
    setTab(id)
    track('demo_tab', { tab: id })
  }

  function showToast(msg) {
    setToast(msg)
    setTimeout(() => setToast(''), 2600)
  }

  return (
    <section className="wrap" style={{ padding: '2.5rem 0 4rem' }}>
      <p className="eyebrow">Live demo · sample data</p>
      <h1 style={{ fontSize: 'clamp(1.8rem, 4vw, 2.6rem)' }}>Click around. This is what you and your guests would see.</h1>

      <div className="tabs" role="tablist" aria-label="Demo screens">
        {tabs.map((t) => (
          <button key={t.id} role="tab" className="tab" aria-selected={tab === t.id} onClick={() => pick(t.id)}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'guest' && <GuestTab />}
      {tab === 'owner' && <OwnerTab />}
      {tab === 'slipping' && <SlippingTab onSend={(n) => showToast(`Offer scheduled for ${n} at their usual time.`)} />}
      {tab === 'why' && <WhyTab />}

      <div className="card" style={{ marginTop: '2rem', display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h3 style={{ margin: 0 }}>Want to see this with your own restaurant?</h3>
          <p className="muted small" style={{ margin: 0 }}>Answer a few quick questions and get your free leak report.</p>
        </div>
        <Link to="/check" className="btn accent" onClick={() => track('cta_click', { where: 'demo' })}>Start the leak check</Link>
      </div>

      {toast && <div className="toast" role="status">{toast}</div>}
    </section>
  )
}

function GuestTab() {
  return (
    <div className="grid-2" style={{ alignItems: 'center' }}>
      <GuestPhone />
      <div>
        <h2>The guest scans, orders, and becomes someone you know</h2>
        <ul className="ticks">
          <li>Menu opens in the browser from the table QR. Nothing to download.</li>
          <li>Sold-out dishes hide themselves. Chef's picks go on top.</li>
          <li>The order goes to the waiter's phone and the kitchen screen.</li>
          <li>One tap with Google to collect points. Now you know who they are and what they love.</li>
        </ul>
        <p className="muted small">Try it: tap + on a few dishes, then place the order.</p>
      </div>
    </div>
  )
}

function OwnerTab() {
  const max = Math.max(...topDishes.map((d) => d.plates))
  return (
    <>
      <div className="dash">
        <div className="card kpi"><div className="label">Sales this week</div><div className="value">KES 412,300</div><div className="delta">+8% vs last week</div></div>
        <div className="card kpi"><div className="label">Orders</div><div className="value">1,046</div><div className="delta">+5% · avg KES 394</div></div>
        <div className="card kpi"><div className="label">Guests who came back</div><div className="value">31%</div><div className="delta">+4 points</div></div>
        <div className="card kpi"><div className="label">Sales vs cash gap</div><div className="value">KES 2,150</div><div className="delta" style={{ color: 'var(--warn)' }}>3 orders to check</div></div>
      </div>
      <div className="grid-2" style={{ marginTop: '1rem' }}>
        <div className="card bars">
          <h3>Top dishes this week</h3>
          {topDishes.map((d) => (
            <div className="row" key={d.name}>
              <span>{d.name}</span>
              <div className="bar" style={{ width: `${(d.plates / max) * 100}%` }} aria-hidden="true" />
              <span className="small">{d.plates}</span>
            </div>
          ))}
          <p className="small muted" style={{ marginTop: '.75rem' }}>
            Goat stew earns KES 340 a plate, chapati KES 38. Push the stew, pair the chapati.
          </p>
        </div>
        <div className="card">
          <h3>Busiest hours</h3>
          <div className="heat" role="img" aria-label="Lunch 12 to 2pm and Friday and Saturday evenings are busiest; 2 to 4pm is slowest">
            <span />
            {heat.days.map((d, i) => <span key={i} style={{ textAlign: 'center' }} className="muted">{d}</span>)}
            {heat.values.map((row, r) => (
              <React.Fragment key={r}>
                <span className="muted">{heat.slots[r]}</span>
                {row.map((v, c) => <div key={c} className="c" style={{ opacity: 0.12 + v * 0.88 }} />)}
              </React.Fragment>
            ))}
          </div>
          <p className="small muted" style={{ marginTop: '.75rem' }}>2 to 4pm is your emptiest slot on weekdays. That's where offers pay off.</p>
        </div>
      </div>
    </>
  )
}

function SlippingTab({ onSend }) {
  const [sent, setSent] = useState({})
  return (
    <div className="card">
      <h3>64 guests haven't come back in twice their usual time</h3>
      <p className="muted small">Each one gets an offer built around what they actually order, at the hour they usually come.</p>
      {slipping.map((g) => (
        <div className="list-row" key={g.name}>
          <div>
            <b>{g.name}</b> <span className="chip warn">{g.days} days away</span>
            <div className="small muted">{g.habit}</div>
            <div className="small">Suggested: {g.offer}</div>
          </div>
          <button
            className="btn small accent"
            disabled={sent[g.name]}
            onClick={() => { setSent((s) => ({ ...s, [g.name]: true })); onSend(g.name); track('demo_action', { action: 'send_offer' }) }}
          >
            {sent[g.name] ? 'Scheduled' : 'Send offer'}
          </button>
        </div>
      ))}
    </div>
  )
}

function WhyTab() {
  const [sel, setSel] = useState(19)
  const max = Math.max(...days.map((d) => d.sales))
  const d = days[sel]
  return (
    <div className="card">
      <h3>Daily sales, last 4 weeks (KES thousands)</h3>
      <p className="small muted">Tap any day. Dark bars are payday days. Blue dots under the bars mark rainy days.</p>
      <div className="daybars" role="group" aria-label="Daily sales bars">
        {days.map((x) => (
          <button
            key={x.i}
            className={x.payday ? 'pay' : ''}
            style={{ height: `${(x.sales / max) * 100}%` }}
            aria-pressed={sel === x.i}
            aria-label={`${x.label}: KES ${x.sales},000`}
            onClick={() => { setSel(x.i); track('demo_action', { action: 'pick_day' }) }}
          />
        ))}
      </div>
      <div style={{ display: 'flex', gap: '3px' }} aria-hidden="true">
        {days.map((x) => <span key={x.i} style={{ flex: 1, display: 'flex', justifyContent: 'center', paddingTop: 4 }}>{x.rain ? <i style={{ width: 8, height: 8, borderRadius: '50%', background: '#3b6ea5', display: 'block' }} /> : null}</span>)}
      </div>
      <div className="grid-4" style={{ marginTop: '1rem' }}>
        <div><div className="small muted">Day</div><b>{d.label}</b></div>
        <div><div className="small muted">Sales</div><b>KES {(d.sales * 1000).toLocaleString()}</b></div>
        <div><div className="small muted">Orders</div><b>{d.orders}</b></div>
        <div><div className="small muted">Average bill</div><b>KES {d.avg}</b></div>
      </div>
      <p style={{ marginTop: '1rem' }}><span className="chip accent">Why</span> {d.why}</p>
    </div>
  )
}
