import React, { useState } from 'react'
import { menu } from '../lib/sampleData'
import { track } from '../lib/track'

// The guest's view after scanning the table QR. Fully clickable, sample data.
export default function GuestPhone({ compact = false }) {
  const [cart, setCart] = useState({})
  const [placed, setPlaced] = useState(false)

  const count = Object.values(cart).reduce((a, b) => a + b, 0)
  const total = Object.entries(cart).reduce((sum, [id, n]) => sum + n * (menu.find((m) => m.id === id)?.price || 0), 0)

  function add(id) {
    setPlaced(false)
    setCart((c) => ({ ...c, [id]: (c[id] || 0) + 1 }))
    track('demo_action', { action: 'add_dish', id })
  }

  const regular = menu.filter((m) => !m.special)
  const items = compact ? regular.slice(0, 4) : regular

  return (
    <div className="phone" aria-label="Guest menu preview">
      <div className="phone-notch" aria-hidden="true" />
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <strong style={{ fontFamily: 'var(--display)', fontSize: '1.15rem' }}>Topline Hotel</strong>
        <span className="small muted">Table 7</span>
      </div>
      <p style={{ margin: '.6rem 0' }}><span className="chip accent">120 points · free soda waiting</span></p>

      <div className="card" style={{ padding: '.8rem 1rem', boxShadow: 'none', borderColor: 'var(--accent)', background: 'var(--accent-soft)' }}>
        <div className="small" style={{ fontWeight: 700, color: '#7a2a08' }}>CHEF RECOMMENDS</div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <b style={{ fontSize: '1.05rem' }}>Goat stew</b>
            <div className="small">KES 650 · today only</div>
          </div>
          <button className="add" aria-label="Add goat stew" onClick={() => add('goat')}>+</button>
        </div>
      </div>

      <div style={{ marginTop: '.5rem' }}>
        {items.map((d) => (
          <div className="dish" key={d.id}>
            <div className="thumb" aria-hidden="true" />
            <div className="grow">
              <b style={{ color: d.soldOut ? 'var(--muted)' : undefined }}>{d.name}</b>
              <span className="small muted">KES {d.price}{d.soldOut ? ' · sold out today' : ''}</span>
            </div>
            <button className="add" disabled={d.soldOut} aria-label={`Add ${d.name}`} onClick={() => add(d.id)}>+</button>
          </div>
        ))}
      </div>

      {count > 0 && !placed && (
        <button
          className="cart"
          style={{ width: '100%', border: 0, cursor: 'pointer', font: 'inherit', fontWeight: 700 }}
          onClick={() => { setPlaced(true); track('demo_action', { action: 'place_order', total }) }}
        >
          <span>{count} item{count > 1 ? 's' : ''} · KES {total.toLocaleString()}</span>
          <span>Place order</span>
        </button>
      )}
      {placed && (
        <div className="cart" style={{ background: 'var(--good)' }} role="status">
          <span>Sent to the waiter. +{Math.round(total / 100)} points</span>
        </div>
      )}
    </div>
  )
}
