import React, { useEffect } from 'react'
import { usePath } from './lib/router'
import Link from './components/Link'
import { track, getRef } from './lib/track'
import { config } from './lib/config'
import Landing from './pages/Landing'
import Demo from './pages/Demo'
import Check from './pages/Check'
import Watch from './pages/Watch'
import Admin from './pages/Admin'

// Page titles for SEO and the browser tab
const titles = {
  '/': 'Bring your regulars back | Restaurant growth demo',
  '/demo': 'Live demo: guest app and owner dashboard',
  '/check': 'Free 2-minute restaurant leak check',
  '/watch': 'Karibu Tena in 90 seconds',
  '/admin': 'Admin',
}


function Header({ path }) {
  return (
    <>
    <div className="testbar" role="note">Test mode · founding-partner waitlist open (10 spots)</div>
    <header className="topbar">
      <div className="wrap">
        <Link to="/" className="logo" aria-label={`${config.brand} home`}>
          <span className="logo-dot" aria-hidden="true" />
          {config.brand}
        </Link>
        <nav className="nav" aria-label="Main">
          <Link to="/demo" className="hide-sm" aria-current={path === '/demo' ? 'page' : undefined}>Demo</Link>
          <Link to="/check" className="btn accent small">Free leak check</Link>
        </nav>
      </div>
    </header>
    </>
  )
}

function Footer() {
  return (
    <footer className="footer">
      <div className="wrap">
        Built in Nairobi by <a href="https://www.elvinsaruni.com" target="_blank" rel="noreferrer">Elvin Saruni</a> and Visualette Solutions.
        All numbers on this site are examples, not real restaurant data.
      </div>
    </footer>
  )
}

export default function App() {
  const rawPath = usePath()
  // Personal outreach links look like /r/<restaurant>. They show the home page.
  const path = rawPath.startsWith('/r/') ? '/' : rawPath

  useEffect(() => {
    getRef() // store ?r= tag if present
    document.title = titles[path] || titles['/']
    if (path !== '/admin') track('page_view', { page: path })
  }, [path])

  if (path === '/admin') return <Admin />

  let page = <Landing />
  if (path === '/demo') page = <Demo />
  if (path === '/check') page = <Check />
  if (path === '/watch') page = <Watch />

  return (
    <>
      <Header path={path} />
      <main>{page}</main>
      <Footer />
    </>
  )
}
