"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.createQuickRepliesParticipant = createQuickRepliesParticipant;
const vscode = __importStar(require("vscode"));
const parser_1 = require("./parser");
const state_1 = require("./state");
const PARTICIPANT_ID = 'quickReplies.yourAgent';
function createQuickRepliesParticipant(context) {
    const participant = vscode.chat.createChatParticipant(PARTICIPANT_ID, async (request, chatContext, response, token) => {
        void token;
        void chatContext;
        const cfg = vscode.workspace.getConfiguration('quickReplies');
        const format = cfg.get('format', 'auto');
        const onSelect = cfg.get('onSelect', 'echoLabel');
        const customTemplate = cfg.get('customTemplate', 'I choose {key}: {label}');
        const maxChoices = cfg.get('maxChoices', 8);
        const special = request.prompt.trim();
        if (/^show example$/i.test(special)) {
            response.markdown(exampleMarkdown());
            response.button({
                title: 'Insert example block into editor',
                command: 'quickReplies.insertExampleBlock'
            });
            return { metadata: { quickReplies: { kind: 'example' } } };
        }
        if (/^use echokey$/i.test(special)) {
            await cfg.update('onSelect', 'echoKey', vscode.ConfigurationTarget.Global);
            response.markdown('Updated setting: `quickReplies.onSelect = "echoKey"`.');
            return { metadata: { quickReplies: { kind: 'config', onSelect: 'echoKey' } } };
        }
        if (/^use echolabel$/i.test(special)) {
            await cfg.update('onSelect', 'echoLabel', vscode.ConfigurationTarget.Global);
            response.markdown('Updated setting: `quickReplies.onSelect = "echoLabel"`.');
            return { metadata: { quickReplies: { kind: 'config', onSelect: 'echoLabel' } } };
        }
        // If the user clicked a follow-up like "A" or typed a key directly.
        const last = (0, state_1.getLastQuickReply)();
        if (last) {
            const choice = last.spec.choices.find((c) => c.key.toLowerCase() === special.toLowerCase());
            if (choice) {
                const output = formatSelectionOutput(onSelect, customTemplate, choice);
                response.markdown(selectionMarkdown(choice, output));
                return {
                    metadata: {
                        quickReplies: {
                            kind: 'selection',
                            selected: choice,
                            output
                        }
                    }
                };
            }
        }
        const parsed = (0, parser_1.parseQuickReply)(request.prompt, format);
        if (!parsed.ok) {
            response.markdown(errorMarkdown(parsed.error));
            response.button({ title: 'Show example', command: 'quickReplies.showExample' });
            return { metadata: { quickReplies: { kind: 'error' } } };
        }
        const spec = {
            ...parsed.value,
            choices: parsed.value.choices.slice(0, Math.max(1, maxChoices))
        };
        const warnings = [];
        if (parsed.value.choices.length > spec.choices.length) {
            warnings.push(`Too many choices (${parsed.value.choices.length}). Showing first ${spec.choices.length}.`);
        }
        (0, state_1.setLastQuickReply)(spec);
        response.markdown(renderQuestionMarkdown(spec, warnings));
        // Render command buttons for each choice.
        for (const choice of spec.choices) {
            response.button({
                title: `${choice.key}: ${choice.label}`,
                command: 'quickReplies.choose',
                arguments: [{ key: choice.key, label: choice.label, participant: PARTICIPANT_ID }]
            });
        }
        // Return metadata so the followupProvider can offer 1-click continuation.
        return {
            metadata: {
                quickReplies: {
                    kind: 'question',
                    question: spec.question,
                    choices: spec.choices
                }
            }
        };
    });
    participant.followupProvider = {
        provideFollowups(result) {
            const meta = result.metadata?.quickReplies;
            const followups = [];
            if (meta?.kind === 'question' && Array.isArray(meta?.choices)) {
                for (const c of meta.choices) {
                    followups.push({ prompt: c.key, label: `${c.key}: ${c.label}` });
                }
            }
            followups.push({ prompt: 'Use echoKey', label: 'Use echoKey' });
            followups.push({ prompt: 'Use echoLabel', label: 'Use echoLabel' });
            followups.push({ prompt: 'Show example', label: 'Show example' });
            return followups;
        }
    };
    participant.iconPath = new vscode.ThemeIcon('list-selection');
    context.subscriptions.push(participant);
    return participant;
}
function renderQuestionMarkdown(spec, warnings) {
    const lines = [];
    lines.push(`**${escapeMarkdown(spec.question)}**`);
    lines.push('');
    lines.push('Options:');
    for (const c of spec.choices) {
        lines.push(`- **${escapeMarkdown(c.key)}**: ${escapeMarkdown(c.label)}`);
    }
    if (spec.default) {
        lines.push('');
        lines.push(`Default: \`${escapeMarkdown(spec.default)}\``);
    }
    if (warnings.length) {
        lines.push('');
        lines.push('---');
        for (const w of warnings) {
            lines.push(`- ${escapeMarkdown(w)}`);
        }
    }
    lines.push('');
    lines.push('_Tip: you can click a suggested follow-up to send a choice back to `@yourAgent`._');
    return lines.join('\n');
}
function selectionMarkdown(choice, output) {
    return [
        `Selected: **${escapeMarkdown(choice.key)}** — ${escapeMarkdown(choice.label)}`,
        '',
        'Output:',
        '',
        `\`${escapeMarkdown(output)}\``
    ].join('\n');
}
function formatSelectionOutput(onSelect, template, choice) {
    switch (onSelect) {
        case 'echoKey':
            return choice.key;
        case 'echoLabel':
            return choice.label;
        case 'customTemplate':
            return template.replaceAll('{key}', choice.key).replaceAll('{label}', choice.label);
        case 'continue':
            return choice.key;
        default:
            return choice.label;
    }
}
function errorMarkdown(message) {
    return [
        '**Quick Replies Agent** could not parse your input.',
        '',
        `Error: ${escapeMarkdown(message)}`,
        '',
        'Use the `quickreply` fenced block or plain text options like `A) ...`.'
    ].join('\n');
}
function exampleMarkdown() {
    return [
        'Example:',
        '',
        '````text',
        '@yourAgent',
        '```quickreply',
        'question: "Continue with step 2?"',
        'choices:',
        '  - key: "A"',
        '    label: "Yes, proceed"',
        '  - key: "B"',
        '    label: "Stop and show plan"',
        '  - key: "C"',
        '    label: "Clarify risks"',
        'default: "A"',
        '```',
        '````'
    ].join('\n');
}
function escapeMarkdown(value) {
    return value.replaceAll('\\', '\\\\').replaceAll('`', '\\`');
}
//# sourceMappingURL=participant.js.map