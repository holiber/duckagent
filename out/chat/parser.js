"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseQuickReply = parseQuickReply;
const yaml_1 = __importDefault(require("yaml"));
const QUICKREPLY_FENCE_RE = /```quickreply\s*([\s\S]*?)```/m;
function isRecord(value) {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}
function normalizeString(value) {
    if (typeof value !== 'string') {
        return undefined;
    }
    const s = value.trim();
    return s.length ? s : undefined;
}
function validateSpec(raw) {
    if (!isRecord(raw)) {
        return { ok: false, error: 'quickreply: expected an object at top-level' };
    }
    const question = normalizeString(raw.question);
    if (!question) {
        return { ok: false, error: 'quickreply: missing required field: question' };
    }
    const choicesRaw = raw.choices;
    if (!Array.isArray(choicesRaw) || choicesRaw.length === 0) {
        return { ok: false, error: 'quickreply: missing required field: choices (non-empty array)' };
    }
    const choices = [];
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
function parseFromQuickReplyFence(prompt, format) {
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
            return validateSpec(yaml_1.default.parse(inner));
        }
        // auto
        try {
            // YAML parser also accepts JSON, but we still try JSON first to give better errors for pure JSON.
            return validateSpec(JSON.parse(inner));
        }
        catch {
            return validateSpec(yaml_1.default.parse(inner));
        }
    }
    catch (e) {
        return { ok: false, error: `Failed to parse quickreply block: ${String(e?.message ?? e)}` };
    }
}
function parsePlainTextOptions(prompt) {
    const lines = prompt
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter((l) => l.length > 0);
    if (lines.length === 0) {
        return { ok: false, error: 'Empty prompt.' };
    }
    const optionRe = /^(?:[-*]\s*)?([A-Za-z0-9]{1,8})\s*(?:[\)\.:\-]|\]\s*|\})\s*(.+)$/;
    const questionParts = [];
    const choices = [];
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
function parseQuickReply(prompt, format) {
    const hasFence = QUICKREPLY_FENCE_RE.test(prompt);
    if (hasFence) {
        // If the user included a quickreply fence, we do NOT fall back to plain-text parsing.
        // This avoids accidentally treating YAML lines like `- key: ...` as plain options.
        return parseFromQuickReplyFence(prompt, format);
    }
    return parsePlainTextOptions(prompt);
}
//# sourceMappingURL=parser.js.map