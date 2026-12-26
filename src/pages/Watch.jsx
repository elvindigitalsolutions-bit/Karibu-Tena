import React, { useRef } from 'react'
import Link from '../components/Link'
import { config } from '../lib/config'
import { track } from '../lib/track'

// /watch: the 90-second version, made for cold emails and first messages.
// Outreach links look like /watch?r=<restaurant>, so the admin page can see who pressed play.
// The full video is one tap away (/#explainer).
const MARKS = [25, 50, 75, 95]

export default function Watch() {
  const sent = useRef(new Set())
  const started = useRef(false)

  function onPlay() {
    if (started.current) return
    started.current = true
    track('video_play', { where: 'watch' })
  }

  function onTime(e) {
    const v = e.currentTarget
    if (!v.duration) return
    const pct = (v.currentTime / v.duration) * 100
    for (const m of MARKS) {
      if (pct >= m && !sent.current.has(m)) {
        sent.current.add(m)
        track('video_progress', { pct: m, where: 'watch' })
      }
    }
  }

  return (
    <section className="section explainer" aria-labelledby="watch-title">
      <div className="wrap">
        <p className="eyebrow">Karibu Tena in 90 seconds</p>
        <h1 id="watch-title" style={{ marginBottom: '.5rem' }}>The regulars who stopped coming</h1>
        <p className="muted" style={{ maxWidth: 640 }}>
          Who is behind it, how it works, and the questions owners ask first. Sound on, captions built in.
        </p>
        <div className="video-frame">
          <video
            controls
            playsInline
            preload="metadata"
            poster={config.shortPoster}
            onPlay={onPlay}
            onTimeUpdate={onTime}
            onEnded={() => track('video_progress', { pct: 100, where: 'watch' })}
          >
            <source src={config.shortUrl} type="video/mp4" />
            <track kind="captions" src="/captions/short.en.vtt" srcLang="en" label="English" />
            Your browser can't play this video. <a href={config.shortUrl}>Download it instead.</a>
          </video>
        </div>
        <div style={{ display: 'flex', gap: '.75rem', flexWrap: 'wrap', marginTop: '1.25rem' }}>
          <Link to="/" className="btn accent" onClick={() => {
            track('cta_click', { where: 'watch-full-video' })
            setTimeout(() => document.getElementById('explainer')?.scrollIntoView({ behavior: 'smooth' }), 150)
          }}>
            Watch the full video (10 min)
          </Link>
          <Link to="/check" className="btn ghost" onClick={() => track('cta_click', { where: 'watch-check' })}>
            Take the 2-minute leak check
          </Link>
        </div>
        <p className="small muted" style={{ marginTop: '1rem' }}>
          First 10 Nairobi restaurants: every feature free for {config.freeMonths} months. No card, no contract.{' '}
          <a href="/captions/short-transcript.txt" target="_blank" rel="noreferrer">Read the transcript</a>
        </p>
      </div>
    </section>
  )
}
