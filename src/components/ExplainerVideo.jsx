import React, { useRef } from 'react'
import { config } from '../lib/config'
import { track } from '../lib/track'

// The explainer on the home page. Each restaurant's link (/r/<name>) is tagged,
// so the admin page can show who pressed play and how far they watched.
const MARKS = [10, 25, 50, 75, 95]

export default function ExplainerVideo() {
  const sent = useRef(new Set())
  const started = useRef(false)

  function onPlay() {
    if (started.current) return
    started.current = true
    track('video_play', { where: 'home' })
  }

  function onTime(e) {
    const v = e.currentTarget
    if (!v.duration) return
    const pct = (v.currentTime / v.duration) * 100
    for (const m of MARKS) {
      if (pct >= m && !sent.current.has(m)) {
        sent.current.add(m)
        track('video_progress', { pct: m })
      }
    }
  }

  return (
    <section className="section explainer" id="explainer" aria-labelledby="explainer-title">
      <div className="wrap">
        <p className="eyebrow">Watch first</p>
        <h2 id="explainer-title">The whole system in one video</h2>
        <p className="muted" style={{ maxWidth: 640 }}>
          What your customers see, what your waiters do, what you see as the owner, and how one visit
          turns into a regular. Sound on, about 10 minutes. Captions are built in. In a hurry? <a href="/watch">Watch the 90-second version</a>.
        </p>
        <div className="video-frame">
          <video
            controls
            playsInline
            preload="none"
            poster={config.explainerPoster}
            onPlay={onPlay}
            onTimeUpdate={onTime}
            onEnded={() => { if (!sent.current.has(100)) { sent.current.add(100); track('video_progress', { pct: 100 }) } }}
          >
            <source src={config.explainerUrl} type="video/mp4" />
            <track kind="captions" src="/captions/explainer.en.vtt" srcLang="en" label="English" />
            Your browser can't play this video. <a href={config.explainerUrl}>Download it instead.</a>
          </video>
        </div>
        <p className="small muted">
          <a href="/captions/explainer-transcript.txt" target="_blank" rel="noreferrer">Read the full transcript</a>
          {' '}·{' '}
          <a href="/captions/explainer.en.vtt" target="_blank" rel="noreferrer">Captions file (WebVTT)</a>
        </p>
        <p className="credits small">
          Made by <a href="https://www.elvinsaruni.com" target="_blank" rel="noreferrer">Elvin Saruni</a> (Elvin Digital Solutions)
          with <b>Visualette Solutions Ltd</b>, a registered Nairobi technology company. Engineering and security led by
          Elvis Sautet Meritei, CTO at <a href="https://enatontech.com" target="_blank" rel="noreferrer">Enaton Tech</a>.
        </p>
      </div>
    </section>
  )
}
