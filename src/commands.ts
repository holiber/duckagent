import * as vscode from 'vscode';

export interface ChooseArgs {
  key: string;
  label?: string;
  participant?: string;
}

export function registerCommands(context: vscode.ExtensionContext): void {
  context.subscriptions.push(
    vscode.commands.registerCommand('quickReplies.choose', async (args: ChooseArgs) => {
      await handleChoose(args);
    })
  );

  context.subscriptions.push(
    vscode.commands.registerCommand('quickReplies.insertExampleBlock', async () => {
      await insertExampleBlock();
    })
  );

  context.subscriptions.push(
    vscode.commands.registerCommand('quickReplies.showExample', async () => {
      await showExample();
    })
  );

  context.subscriptions.push(
    vscode.commands.registerCommand('quickReplies.showHelp', async () => {
      await showHelp();
    })
  );
}

async function handleChoose(args: ChooseArgs): Promise<void> {
  const key = args?.key;
  const label = args?.label ?? '';

  if (!key) {
    void vscode.window.showErrorMessage('Quick Replies: missing choice key.');
    return;
  }

  const cfg = vscode.workspace.getConfiguration('quickReplies');
  const onSelect = cfg.get<'echoKey' | 'echoLabel' | 'customTemplate' | 'continue'>('onSelect', 'echoLabel');
  const customTemplate = cfg.get<string>('customTemplate', 'I choose {key}: {label}');

  let output: string;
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
    void vscode.window.showInformationMessage(
      `Selected ${key}${label ? ` — ${label}` : ''}. Copied output to clipboard. Use a suggested follow-up to send it back to chat.`
    );
  }
}

async function showExample(): Promise<void> {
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

async function insertExampleBlock(): Promise<void> {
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

async function showHelp(): Promise<void> {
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

async function trySendToChat(query: string): Promise<boolean> {
  const attempts: Array<() => Thenable<unknown>> = [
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
    } catch {
      // keep trying
    }
  }

  return false;
}
