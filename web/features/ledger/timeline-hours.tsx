'use client'

import { useMemo, useState, type RefObject } from 'react'
import { clock, layoutFilledBlocks, type Category, type LedgerRecord } from '@/shared/lib/ledger-v2'
import { ActivityBlock } from './activity-block'
import { useTimelineDrag } from './use-timeline-drag'

export const HOUR_ROW_HEIGHT = 72
type Span = { start: number; end: number }
type Props = {
  scroll: RefObject<HTMLDivElement | null>
  records: LedgerRecord[]
  categories: Category[]
  editing: string | null
  selection: Span | null
  enabled: boolean
  ready: boolean
  nowMinute: number | null
  onCreate: (span: Span) => void
  onEdit: (id: string) => void
}

export function TimelineHours({ scroll, records, categories, editing, selection, enabled, ready, nowMinute, onCreate, onEdit }: Props) {
  const [preview, setPreview] = useState<Span | null>(null)
  const startDrag = useTimelineDrag({ scroll, enabled, onPreview: setPreview, onCreate, onEdit })
  const span = preview ?? selection
  const hours = useMemo(() => Array.from({ length: 24 }, (_, hour) =>
    ready ? layoutFilledBlocks(records, hour * 60, (hour + 1) * 60) : []), [ready, records])
  // Keep saved blocks out of pointer-driven renders. Only the provisional span changes.
  const activityBlocks = useMemo(() => hours.map((blocks, hour) => blocks.map(({ record, start, end, slot, slots, showLabel }) =>
    <ActivityBlock key={record.id + '-' + start} record={record} categories={categories} selected={editing === record.id}
      start={start} end={end} hourStart={hour * 60} slot={slot} slots={slots} showLabel={showLabel} onSelect={onEdit} />
  )), [hours, categories, editing, onEdit])

  return <div className="timeline-scroll" ref={scroll} aria-label="一天的时间轴">
    {activityBlocks.map((blocks, hour) => {
      const start = hour * 60, end = start + 60
      return <div className="hour-row" key={hour} data-hour={hour}>
        <div className="hour-label"><b>{String(hour).padStart(2, '0')}</b><span>:00</span></div>
        <div className="hour-track" style={{ height: HOUR_ROW_HEIGHT }} onPointerDown={e => startDrag(e, hour)}>
          {span && span.start < end && span.end > start && <div className="selection-block" style={{
            left: (Math.max(span.start, start) - start) / 60 * 100 + '%',
            width: (Math.min(span.end, end) - Math.max(span.start, start)) / 60 * 100 + '%',
          }} />}
          {blocks}
          {nowMinute !== null && Math.floor(nowMinute / 60) === hour &&
            <div className="now-line" style={{ left: (nowMinute % 60) / 60 * 100 + '%' }}><i /><span>{clock(nowMinute)}</span></div>}
        </div>
      </div>
    })}
  </div>
}
