import type { Summary } from '@poc/protocol'

const time = new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit' })

export function SummaryView({ summary }: { summary: Summary }) {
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
              </li>
            ))}
          </ul>
        )}
    </div>
  )
}
