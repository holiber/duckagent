import { describe, expect, test } from 'vitest';
import { parseQuickReply } from '../src/chat/parser';

describe('parseQuickReply', () => {
  test('parses YAML quickreply block', () => {
    const prompt = [
      '```quickreply',
      'question: "Continue?"',
      'choices:',
      '  - key: "A"',
      '    label: "Yes"',
      '  - key: "B"',
      '    label: "No"',
      'default: "A"',
      '```'
    ].join('\n');

    const res = parseQuickReply(prompt, 'yaml');
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.value.question).toBe('Continue?');
      expect(res.value.choices).toHaveLength(2);
      expect(res.value.default).toBe('A');
    }
  });

  test('parses JSON quickreply block', () => {
    const prompt = [
      '```quickreply',
      JSON.stringify({
        question: 'Pick one',
        choices: [
          { key: 'A', label: 'Alpha' },
          { key: 'B', label: 'Beta' }
        ],
        default: 'B'
      }),
      '```'
    ].join('\n');

    const res = parseQuickReply(prompt, 'json');
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.value.question).toBe('Pick one');
      expect(res.value.choices[1].key).toBe('B');
      expect(res.value.default).toBe('B');
    }
  });

  test('parses plain text options', () => {
    const prompt = [
      'Continue with step 2?',
      'A) Yes, proceed',
      'B) Stop and show plan',
      'C) Clarify risks'
    ].join('\n');

    const res = parseQuickReply(prompt, 'auto');
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.value.question).toContain('Continue with step 2?');
      expect(res.value.choices.map((c) => c.key)).toEqual(['A', 'B', 'C']);
    }
  });

  test('rejects missing question', () => {
    const prompt = [
      '```quickreply',
      'choices:',
      '  - key: "A"',
      '    label: "Yes"',
      '```'
    ].join('\n');

    const res = parseQuickReply(prompt, 'yaml');
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error).toMatch(/question/i);
    }
  });
});
