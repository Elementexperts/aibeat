'use client'

import { useRef } from 'react'
import Link from 'next/link'
import { Menu, X } from 'lucide-react'

export function MobileNavigation({ items }: { items: ReadonlyArray<{ label: string; href: string }> }) {
  const menu = useRef<HTMLDetailsElement>(null)
  const trigger = useRef<HTMLElement>(null)

  function close() {
    if (menu.current) menu.current.open = false
  }

  return (
    <details
      ref={menu}
      className="group lg:hidden"
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) close()
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && menu.current?.open) {
          event.preventDefault()
          close()
          trigger.current?.focus()
        }
      }}
    >
      <summary
        ref={trigger}
        aria-label="Navigation menu"
        title="Navigation menu"
        className="flex h-10 w-9 cursor-pointer list-none items-center justify-center rounded-full border border-[var(--aibeat-border-strong)] text-[var(--aibeat-text)] transition-colors hover:bg-[var(--aibeat-card)] [&::-webkit-details-marker]:hidden sm:w-10"
      >
        <Menu aria-hidden="true" className="h-4 w-4 group-open:hidden" />
        <X aria-hidden="true" className="hidden h-4 w-4 group-open:block" />
      </summary>
      <ul className="absolute inset-x-3 top-full mt-2 hidden max-h-[calc(100dvh-5rem)] gap-0.5 overflow-y-auto rounded-2xl border border-[var(--aibeat-border-strong)] bg-[var(--aibeat-bg-elevated)] p-2 shadow-xl group-open:grid sm:left-auto sm:right-6 sm:w-64">
        {items.map(({ href, label }) => (
          <li key={href}>
            <Link href={href} onClick={close} className="flex min-h-11 items-center rounded-xl px-3 py-2 text-sm font-semibold text-[var(--aibeat-text)] transition-colors hover:bg-[var(--aibeat-card)]">
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </details>
  )
}
