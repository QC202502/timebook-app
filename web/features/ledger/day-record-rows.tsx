import { memo } from 'react'
import { activityTitle, categoryOf, clock, secondaryNames, type Category, type LedgerRecord } from '@/shared/lib/ledger-v2'

type Props = {
  records: LedgerRecord[]
  categories: Category[]
  editing: string | null
  onEdit: (id: string) => void
  onView?: (id: string) => void
}

export const DayRecordRows = memo(function DayRecordRows({ records, categories, editing, onEdit, onView }: Props) {
  return <tbody>{records.map(record => {
    const title = activityTitle(record, categories)
    const category = categoryOf(record.category, categories)
    const start = clock(record.start)
    return <tr key={record.id} className={editing === record.id ? 'row-selected' : ''}>
      <td className="mono">{start} <span>—</span> {clock(record.end)}{record.approximate && <em>约</em>}</td>
      <td><i className="record-dot" style={{ background: category.color }} />{title}
        {record.stage && record.activitySource !== 'category' && <small className="record-secondary">制作阶段 · {record.stage}</small>}
      </td>
      <td>{category.name}<small className="record-secondary">{secondaryNames(record, categories) || '未设二级'}</small></td>
      <td>{record.project || '—'}</td><td>{record.end - record.start} 分钟</td>
      <td>{onView && <button aria-label={`查看事情 ${title} ${start}`} onClick={() => onView(record.id)}>查看事情</button>}
        <button aria-label={`编辑 ${title} ${start}`} onClick={() => onEdit(record.id)}>编辑 ↗</button>
      </td>
    </tr>
  })}</tbody>
})
