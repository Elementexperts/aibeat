'use client'

import { useEffect, useState } from 'react'

const dateFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
const timeFormat = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' })

export function TopBar() {
  const [now, setNow] = useState<Date | null>(null)

  useEffect(() => {
    const update = () => setNow(new Date())
    update()
    const interval = window.setInterval(update, 10_000)
    window.addEventListener('focus', update)
    return () => {
      window.clearInterval(interval)
      window.removeEventListener('focus', update)
    }
  }, [])

  return (
    <div data-site-topbar className="border-b border-[var(--aibeat-border)] bg-[var(--aibeat-card)] font-mono text-[11px] text-[var(--aibeat-text-secondary)]">
      <div className="site-shell flex min-h-7 items-center gap-x-3 py-1">
        {now && (
          <time dateTime={now.toISOString()} title="Your local date and time" className="whitespace-nowrap">
            {dateFormat.format(now)} · {timeFormat.format(now)}
          </time>
        )}
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-cyan-500" />
          AI discovery desk
        </span>
      </div>
    </div>
  )
}
