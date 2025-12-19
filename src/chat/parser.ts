import YAML from 'yaml';

export type QuickRepliesFormat = 'yaml' | 'json' | 'auto';

export interface QuickReplyChoice {
  key: string;
  label: string;
}

export interface QuickReplySpec {
  question: string;
  choices: QuickReplyChoice[];
  default?: string;
}

export type ParseResult =
  | { ok: true; value: QuickReplySpec; warnings: string[] }
  | { ok: false; error: string };

const QUICKREPLY_FENCE_RE = /```quickreply\s*([\s\S]*?)```/m;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function normalizeString(value: unknown): string | undefined {
  if (typeof value !== 'string') {
    return undefined;
  }
  const s = value.trim();
  return s.length ? s : undefined;
}

function validateSpec(raw: unknown): ParseResult {
  if (!isRecord(raw)) {
    return { ok: false, error: 'quickreply: expected an object at top-level' };
  }

  const question = normalizeString(raw.question);
  if (!question) {
    return { ok: false, error: 'quickreply: missing required field: question' };
  }

  const choicesRaw = (raw as any).choices as unknown;
  if (!Array.isArray(choicesRaw) || choicesRaw.length === 0) {
    return { ok: false, error: 'quickreply: missing required field: choices (non-empty array)' };
  }

  const choices: QuickReplyChoice[] = [];
  for (const item of choicesRaw) {
    if (!isRecord(item)) {
      return { ok: false, error: 'quickreply: each choice must be an object with key/label' };
    }

    const key = normalizeString(item.key);
    const label = normalizeString(item.label);
    if (!key || !label) {
      return { ok: false, error: 'quickreply: each choice must have non-empty key and label' };
    }

    choices.push({ key, label });
  }

  const def = normalizeString(raw.default);
  return { ok: true, value: { question, choices, default: def }, warnings: [] };
}

function parseFromQuickReplyFence(prompt: string, format: QuickRepliesFormat): ParseResult {
  const match = prompt.match(QUICKREPLY_FENCE_RE);
  if (!match) {
    return { ok: false, error: 'No ```quickreply``` block found.' };
  }

  const inner = match[1]?.trim() ?? '';
  if (!inner) {
    return { ok: false, error: 'quickreply block is empty.' };
  }

  try {
    if (format === 'json') {
      return validateSpec(JSON.parse(inner));
    }

    if (format === 'yaml') {
      return validateSpec(YAML.parse(inner));
    }

    // auto
    try {
      // YAML parser also accepts JSON, but we still try JSON first to give better errors for pure JSON.
      return validateSpec(JSON.parse(inner));
    } catch {
      return validateSpec(YAML.parse(inner));
    }
  } catch (e: any) {
    return { ok: false, error: `Failed to parse quickreply block: ${String(e?.message ?? e)}` };
  }
}

function parsePlainTextOptions(prompt: string): ParseResult {
  const lines = prompt
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length === 0) {
    return { ok: false, error: 'Empty prompt.' };
  }

  const optionRe = /^(?:[-*]\s*)?([A-Za-z0-9]{1,8})\s*(?:[\)\.:\-]|\]\s*|\})\s*(.+)$/;

  const questionParts: string[] = [];
  const choices: QuickReplyChoice[] = [];

  let seenAnyOption = false;
  for (const line of lines) {
    const m = line.match(optionRe);
    if (m) {
      seenAnyOption = true;
      const key = m[1].trim();
      const label = m[2].trim();
      if (key && label) {
        choices.push({ key, label });
      }
      continue;
    }

    if (!seenAnyOption) {
      questionParts.push(line);
    }
  }

  if (!seenAnyOption || choices.length === 0) {
    return { ok: false, error: 'No plain-text options found.' };
  }

  const question = questionParts.join(' ').trim() || 'Choose one option:';
  return { ok: true, value: { question, choices }, warnings: [] };
}

export function parseQuickReply(prompt: string, format: QuickRepliesFormat): ParseResult {
  const hasFence = QUICKREPLY_FENCE_RE.test(prompt);
  if (hasFence) {
    // If the user included a quickreply fence, we do NOT fall back to plain-text parsing.
    // This avoids accidentally treating YAML lines like `- key: ...` as plain options.
    return parseFromQuickReplyFence(prompt, format);
  }

  return parsePlainTextOptions(prompt);
}
