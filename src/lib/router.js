import { useEffect, useState } from 'react'

// Tiny router: four pages don't need a routing library.
export function navigate(to) {
  window.history.pushState({}, '', to)
  window.dispatchEvent(new PopStateEvent('popstate'))
  window.scrollTo(0, 0)
}

export function usePath() {
  const [path, setPath] = useState(window.location.pathname)
  useEffect(() => {
    const onPop = () => setPath(window.location.pathname)
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])
  return path
}

// Keeps the ?r= tag when moving between pages.
export function withRef(path) {
  const r = sessionStorage.getItem('cs_ref')
  return r ? `${path}?r=${r}` : path
}
