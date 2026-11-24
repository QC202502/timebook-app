'use client'

import { useLayoutEffect, useRef } from 'react'

type Point = { x: number; y: number }

export function useCategoryReorder(order: string) {
  const list = useRef<HTMLDivElement>(null)
  const previous = useRef<Map<HTMLElement, Point> | null>(null)
  function capture() {
    previous.current = null
    if (!list.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const positions = new Map<HTMLElement, Point>()
    for (const row of list.current.querySelectorAll<HTMLElement>('.primary-item, .secondary-item')) {
      const box = row.getBoundingClientRect()
      if (box.bottom > 0 && box.top < window.innerHeight) positions.set(row, { x: box.left, y: box.top })
    }
    previous.current = positions
  }
  useLayoutEffect(() => {
    const positions = previous.current
    previous.current = null
    if (!positions || !list.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const moves = []
    for (const [row, point] of positions) {
      if (!row.isConnected) continue
      row.getAnimations().forEach(animation => animation.cancel())
      const box = row.getBoundingClientRect()
      const dx = point.x - box.left, dy = point.y - box.top
      if ((dx || dy) && box.bottom > 0 && box.top < window.innerHeight) moves.push({ row, dx, dy })
    }
    const style = getComputedStyle(list.current)
    const duration = parseFloat(style.getPropertyValue('--reveal-time'))
    for (const { row, dx, dy } of moves) {
      row.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], {
        duration, easing: style.getPropertyValue('--settle').trim(),
      })
    }
  }, [order])
  return { list, capture }
}
