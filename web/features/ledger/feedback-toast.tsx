'use client'

import { useLayoutEffect, useRef } from 'react'

type Props = { message: string; canUndo: boolean; busy: boolean; onUndo: () => void; onDismiss: () => void }

export function FeedbackToast({ message, canUndo, busy, onUndo, onDismiss }: Props) {
  const open = Boolean(message || canUndo)
  const current = message || '上一步操作可撤销'
  const last = useRef({ message: '', canUndo: false })
  useLayoutEffect(() => {
    if (open) last.current = { message: current, canUndo }
  }, [open, current, canUndo])
  return <div className="toast" role="status" data-open={open} aria-hidden={!open} inert={!open}>
    <span className="value-change" key={open ? current : last.current.message}>{open ? current : last.current.message}</span>
    {(open ? canUndo : last.current.canUndo) && <button disabled={busy} onClick={onUndo}>撤销</button>}
    <button aria-label="关闭提示" onClick={onDismiss}>×</button>
  </div>
}
