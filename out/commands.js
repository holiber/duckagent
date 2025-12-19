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
exports.registerCommands = registerCommands;
const vscode = __importStar(require("vscode"));
function registerCommands(context) {
    context.subscriptions.push(vscode.commands.registerCommand('quickReplies.choose', async (args) => {
        await handleChoose(args);
    }));
    context.subscriptions.push(vscode.commands.registerCommand('quickReplies.insertExampleBlock', async () => {
        await insertExampleBlock();
    }));
    context.subscriptions.push(vscode.commands.registerCommand('quickReplies.showExample', async () => {
        await showExample();
    }));
    context.subscriptions.push(vscode.commands.registerCommand('quickReplies.showHelp', async () => {
        await showHelp();
    }));
}
async function handleChoose(args) {
    const key = args?.key;
    const label = args?.label ?? '';
    if (!key) {
        void vscode.window.showErrorMessage('Quick Replies: missing choice key.');
        return;
    }
    const cfg = vscode.workspace.getConfiguration('quickReplies');
    const onSelect = cfg.get('onSelect', 'echoLabel');
    const customTemplate = cfg.get('customTemplate', 'I choose {key}: {label}');
    let output;
    switch (onSelect) {
        case 'echoKey':
            output = key;
            break;
        case 'echoLabel':
            output = label || key;
            break;
        case 'customTemplate':
            output = customTemplate.replaceAll('{key}', key).replaceAll('{label}', label || key);
            break;
        case 'continue':
            output = key;
            break;
        default:
            output = label || key;
    }
    // Best-effort: try to send to chat natively using built-in commands.
    // If it doesn't work in the host IDE, we still copy output to clipboard.
    await vscode.env.clipboard.writeText(output);
    const participantName = 'yourAgent';
    const query = `@${participantName} ${key}`;
    const sent = await trySendToChat(query);
    if (!sent) {
        void vscode.window.showInformationMessage(`Selected ${key}${label ? ` — ${label}` : ''}. Copied output to clipboard. Use a suggested follow-up to send it back to chat.`);
    }
}
async function showExample() {
    const participantName = 'yourAgent';
    const query = `@${participantName} Show example`;
    const sent = await trySendToChat(query);
    if (!sent) {
        const example = [
            '@yourAgent',
            '```quickreply',
            'question: \"Continue with step 2?\"',
            'choices:',
            '  - key: \"A\"',
            '    label: \"Yes, proceed\"',
            '  - key: \"B\"',
            '    label: \"Stop and show plan\"',
            '  - key: \"C\"',
            '    label: \"Clarify risks\"',
            'default: \"A\"',
            '```'
        ].join('\n');
        await vscode.env.clipboard.writeText(example);
        void vscode.window.showInformationMessage('Example copied to clipboard. Paste it into chat (or use the suggested follow-up “Show example”).');
    }
}
async function insertExampleBlock() {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
        void vscode.window.showErrorMessage('No active editor to insert into.');
        return;
    }
    const example = [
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
        ''
    ].join('\n');
    await editor.edit((b) => b.insert(editor.selection.active, example));
}
async function showHelp() {
    const msg = [
        'Quick Replies Chat Participant',
        '',
        'In chat, send a message to @yourAgent and include either:',
        '- a ```quickreply fenced block (YAML/JSON), or',
        '- plain options like A) / B) / C) lines.',
        '',
        'Tip: suggested follow-ups can send the selection back to @yourAgent.'
    ].join('\n');
    await vscode.window.showInformationMessage(msg, { modal: true });
}
async function trySendToChat(query) {
    const attempts = [
        // Some VS Code builds accept an args-object for chat open.
        () => vscode.commands.executeCommand('workbench.action.chat.open', { query }),
        () => vscode.commands.executeCommand('workbench.action.chat.open', query),
        // Fallbacks: at least open chat.
        () => vscode.commands.executeCommand('workbench.action.chat.open'),
        // Some builds have a dedicated submit command.
        () => vscode.commands.executeCommand('workbench.action.chat.submit')
    ];
    for (const attempt of attempts) {
        try {
            await attempt();
            return true;
        }
        catch {
            // keep trying
        }
    }
    return false;
}
//# sourceMappingURL=commands.js.map