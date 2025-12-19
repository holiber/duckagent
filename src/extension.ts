import * as vscode from 'vscode';
import { registerCommands } from './commands';
import { createQuickRepliesParticipant } from './chat/participant';

export function activate(context: vscode.ExtensionContext): void {
  registerCommands(context);
  createQuickRepliesParticipant(context);
}

export function deactivate(): void {
  // no-op
}
