import React from 'react'
import Link from '../components/Link'
import GuestPhone from '../components/GuestPhone'
import ExplainerVideo from '../components/ExplainerVideo'
import { config } from '../lib/config'
import { track } from '../lib/track'

const pains = [
  {
    say: '"After 3pm hakuna watu."',
    title: 'Empty afternoons',
    kes: 'Slow hours',
    text: 'Send a lunch-leftover or tea-time offer only to guests who usually come at that time.',
  },
  {
    say: '"Wateja wanakuja mara moja."',
    title: 'Guests who never return',
    kes: '1 visit, then gone',
    text: 'Every guest who scans gets a reason to come back: points, a free soda, their favourite dish.',
  },
  {
    say: '"Mauzo hazilingani na pesa."',
    title: 'Sales and cash don’t match',
    kes: 'Daily check',
    text: 'Orders, till and M-Pesa side by side every night, so missing money shows up the same day.',
  },
  {
    say: '"Tunamwaga chakula."',
    title: 'Food thrown away',
    kes: 'Leftovers sold',
    text: 'Tap "12 plates left" and the system offers them to people who love that dish, tonight.',
  },
]

export default function Landing() {
  return (
    <>
      <section className="wrap hero">
        <div>
          <p className="eyebrow">For Nairobi restaurants</p>
          <h1>Know every guest. Bring them back. Stop the leaks.</h1>
          <p className="lead">
            A table QR menu that turns one-time guests into regulars, and shows you in shillings
            what sold, when, and where money is slipping away.
          </p>
          <div className="hero-actions">
            <Link to="/check" className="btn accent" onClick={() => track('cta_click', { where: 'hero' })}>
              Take the free 2-minute leak check
            </Link>
            <a href="#explainer" className="link-btn" onClick={() => track('cta_click', { where: 'hero-video' })}>or watch the video</a>
          </div>
          <p className="small muted" style={{ marginTop: '1rem' }}>
            Free pilot: {config.freeMonths} months free for founding restaurants in Nairobi. No contract.
          </p>
        </div>
        <GuestPhone compact />
      </section>

      <ExplainerVideo />

      <section className="section alt">
        <div className="wrap">
          <p className="eyebrow">What owners tell us</p>
          <h2>Four leaks every restaurant knows</h2>
          <div className="grid-4" style={{ marginTop: '1.5rem' }}>
            {pains.map((p) => (
              <article className="card pain" key={p.title}>
                <blockquote>{p.say}</blockquote>
                <h3>{p.title}</h3>
                <div className="kes">{p.kes}</div>
                <p className="small muted">{p.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <p className="eyebrow">How it works</p>
          <h2>Three steps, no new hardware</h2>
          <div className="grid-3" style={{ marginTop: '1.5rem' }}>
            <div className="card">
              <div className="step-num">1</div>
              <h3>Guests scan and order</h3>
              <p className="muted small">The QR on the table opens your menu in the browser. No app to download. Orders go straight to the waiter and kitchen.</p>
            </div>
            <div className="card">
              <div className="step-num">2</div>
              <h3>They come back</h3>
              <p className="muted small">Points, birthday treats and well-timed offers land on their phone, at most twice a week, never spam.</p>
            </div>
            <div className="card">
              <div className="step-num">3</div>
              <h3>You see everything</h3>
              <p className="muted small">Best dishes by hour, guests slipping away, profit per plate, and a daily check of sales against cash.</p>
            </div>
          </div>
          <p style={{ marginTop: '1.5rem' }}>
            <Link to="/demo" className="btn ghost">Click through the demo</Link>
          </p>
        </div>
      </section>

      <section className="section alt">
        <div className="wrap">
          <div className="offer">
            <div>
              <p className="eyebrow">Founding partners</p>
              <h2>{config.freeMonths} months free for founding restaurants</h2>
              <ul className="ticks">
                <li>First wave of 10, set up personally: menu, QR cards, staff training</li>
                <li>Your data stays yours. Download it any time</li>
                <li>All we ask: honest feedback, so we build it around you</li>
                <li>No contract. Stop whenever you want</li>
              </ul>
            </div>
            <div>
              <p className="muted">Start with a 2-minute check. You get a short report on where your restaurant is likely losing money, and a place on the waitlist.</p>
              <Link to="/check" className="btn accent" onClick={() => track('cta_click', { where: 'offer' })}>
                Start the leak check
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
