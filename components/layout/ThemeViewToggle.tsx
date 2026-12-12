'use client'

import { useEffect, useState } from 'react'
import { Moon, Sun } from 'lucide-react'

const STORAGE_KEY = 'aibeat-site-theme'

type SiteTheme = 'dark' | 'light'

function applyTheme(theme: SiteTheme) {
  document.documentElement.dataset.siteTheme = theme
  document.documentElement.style.colorScheme = theme
}

export function ThemeViewToggle() {
  const [theme, setTheme] = useState<SiteTheme>('dark')

  useEffect(() => {
    let savedTheme: string | null = null
    try { savedTheme = window.localStorage.getItem(STORAGE_KEY) } catch { /* Storage may be blocked. */ }
    const initialTheme = savedTheme === 'light' ? 'light' : 'dark'
    setTheme(initialTheme)
    applyTheme(initialTheme)
  }, [])

  function toggleTheme() {
    const nextTheme = theme === 'dark' ? 'light' : 'dark'
    setTheme(nextTheme)
    applyTheme(nextTheme)
    try { window.localStorage.setItem(STORAGE_KEY, nextTheme) } catch { /* Theme still works in this tab. */ }
  }

  const label = theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="inline-flex h-10 w-9 items-center justify-center rounded-full border border-[var(--aibeat-border-strong)] text-[var(--aibeat-text)] transition-colors hover:bg-[var(--aibeat-card)] sm:w-10"
      aria-label={label}
      title={label}
    >
      {theme === 'dark' ? <Sun aria-hidden="true" className="h-4 w-4" /> : <Moon aria-hidden="true" className="h-4 w-4" />}
    </button>
  )
}
