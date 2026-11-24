'use client'

import { useLayoutEffect, useRef, type ReactNode } from 'react'

export function LedgerNavigation({ current, children }: { current: string; children: ReactNode }) {
  const nav = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const bar = nav.current!
    const active = bar.querySelector<HTMLElement>('[aria-current="page"]')
    if (!active) return
    function align() {
      bar.style.setProperty('--nav-left', active!.offsetLeft + 'px')
      bar.style.setProperty('--nav-width', String(active!.offsetWidth))
      bar.dataset.measured = 'true'
    }
    align()
    const observer = new ResizeObserver(align)
    observer.observe(bar)
    bar.querySelectorAll('button').forEach(button => observer.observe(button))
    return () => observer.disconnect()
  }, [current])
  return <nav ref={nav} className="ledger-navigation" aria-label="主导航">{children}</nav>
}
