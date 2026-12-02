import * as vscode from 'vscode';
import { createShipSheetPlugin } from '../../src/plugin/index.js';

export function activate(context: vscode.ExtensionContext): void {
  const disposable = vscode.commands.registerCommand('shipsheet.generate', async () => {
    const folder = vscode.workspace.workspaceFolders?.[0];
    if (!folder) {
      vscode.window.showErrorMessage('ShipSheet: open a folder first.');
      return;
    }
    const plugin = createShipSheetPlugin({ repoPath: folder.uri.fsPath });
    plugin.init(folder.uri.fsPath);
    const sheet = await plugin.generate();
    const html = plugin.render('html', sheet);
    const panel = vscode.window.createWebviewPanel('shipsheet', 'Ship Sheet', vscode.ViewColumn.One, { enableScripts: true });
    panel.webview.html = html;
  });
  context.subscriptions.push(disposable);
}

export function deactivate(): void {}
