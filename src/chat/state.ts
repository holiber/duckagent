import type { QuickReplySpec } from './parser';

export interface StoredQuickReply {
  spec: QuickReplySpec;
  storedAt: number;
}

let last: StoredQuickReply | undefined;

export function setLastQuickReply(spec: QuickReplySpec): void {
  last = { spec, storedAt: Date.now() };
}

export function getLastQuickReply(): StoredQuickReply | undefined {
  return last;
}
