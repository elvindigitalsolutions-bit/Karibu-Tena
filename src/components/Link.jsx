import React from 'react'
import { navigate, withRef } from '../lib/router'

// In-site link that keeps the ?r= tag and avoids full page reloads.
export default function Link({ to, children, onClick, ...rest }) {
  return (
    <a
      href={withRef(to)}
      onClick={(e) => {
        if (onClick) onClick(e)
        if (e.metaKey || e.ctrlKey) return
        e.preventDefault()
        navigate(withRef(to))
      }}
      {...rest}
    >
      {children}
    </a>
  )
}
