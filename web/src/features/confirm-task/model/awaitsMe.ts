import { isAssignee, type Summary } from '@poc/protocol'

/** Việc này còn chờ chính mình trả lời. */
export const awaitsMe = (item: Summary['actionItems'][number], myName: string) =>
  Boolean(item.assignee && !item.response && isAssignee(item.assignee, myName))
