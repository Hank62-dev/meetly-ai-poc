import type { Summary } from '@poc/protocol'
import type { ReactNode } from 'react'

const time = new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit' })

type Item = Summary['actionItems'][number]

export function SummaryView({ summary, renderAction }: { summary: Summary; renderAction?: (item: Item) => ReactNode }) {
  return (
    <div className="summary">
      <p className="muted summary-time">Cập nhật lúc {time.format(summary.generatedAt)}</p>
      <h3>Ý chính</h3>
      <ul className="summary-points">
        {summary.keyPoints.map((point, i) => <li key={i}>{point}</li>)}
      </ul>
      <h3>Việc cần làm</h3>
      {summary.actionItems.length === 0
        ? <p className="muted">Chưa có việc nào được giao.</p>
        : (
          <ul className="summary-actions">
            {summary.actionItems.map((item, i) => (
              <li key={i}>
                <span>{item.task}</span>
                <span className="assignee">{item.assignee ?? 'Chưa rõ ai'}</span>
                {item.response && (
                  <span className={item.response.accepted ? 'task-status' : 'task-status declined'}>
                    {item.response.name} {item.response.accepted ? 'đã nhận' : 'báo không phải việc của mình'}
                  </span>
                )}
                {renderAction?.(item)}
              </li>
            ))}
          </ul>
        )}
    </div>
  )
}
