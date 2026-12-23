import type { Summary } from '@poc/protocol';

export type SummaryDraft = Pick<Summary, 'keyPoints' | 'actionItems'>;

/** Bỏ người được giao mà không ai nhắc tới trong họp: thà để trống còn hơn gán bừa. */
export function keepKnownAssignees(draft: SummaryDraft, mentioned: string): SummaryDraft {
  const normalize = (text: string) => text.normalize('NFC').toLocaleLowerCase('vi');
  const corpus = normalize(mentioned);
  // Khớp nguyên từ: "An" không được tính là có trong "quan".
  const isMentioned = (name: string) =>
    new RegExp(`(?<![\\p{L}\\p{M}\\p{N}])${normalize(name).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{M}\\p{N}])`, 'u').test(corpus);
  return {
    keyPoints: draft.keyPoints,
    actionItems: draft.actionItems.map((item) => {
      const name = item.assignee?.trim();
      return { task: item.task, assignee: name && isMentioned(name) ? name : null };
    }),
  };
}

export function toMarkdown(summary: Summary): string {
  const points = summary.keyPoints.map((p) => `- ${p}`);
  const actions = summary.actionItems.map((a) => {
    const status = a.response ? ` (${a.response.name} ${a.response.accepted ? 'đã nhận' : 'báo không phải việc của mình'})` : '';
    return `- [${a.response?.accepted ? 'x' : ' '}] ${a.assignee ? `${a.assignee}: ` : ''}${a.task}${status}`;
  });
  return ['# Tóm tắt cuộc họp', '', '## Ý chính', ...points, '', '## Việc cần làm', ...(actions.length ? actions : ['Không có.']), ''].join('\n');
}
