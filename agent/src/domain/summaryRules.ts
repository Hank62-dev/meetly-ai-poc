import type { Summary } from '@poc/protocol';

export type SummaryDraft = Pick<Summary, 'keyPoints' | 'actionItems'>;

/** Bỏ người được giao mà không ai nhắc tới trong họp: thà để trống còn hơn gán bừa. */
export function keepKnownAssignees(draft: SummaryDraft, mentioned: string): SummaryDraft {
  const corpus = mentioned.toLocaleLowerCase('vi');
  return {
    keyPoints: draft.keyPoints,
    actionItems: draft.actionItems.map((item) => {
      const name = item.assignee?.trim();
      return { task: item.task, assignee: name && corpus.includes(name.toLocaleLowerCase('vi')) ? name : null };
    }),
  };
}

export function toMarkdown(summary: Summary): string {
  const points = summary.keyPoints.map((p) => `- ${p}`);
  const actions = summary.actionItems.map((a) => `- [ ] ${a.assignee ? `${a.assignee}: ` : ''}${a.task}`);
  return ['# Tóm tắt cuộc họp', '', '## Ý chính', ...points, '', '## Việc cần làm', ...(actions.length ? actions : ['Không có.']), ''].join('\n');
}
