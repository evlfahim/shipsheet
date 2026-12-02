import * as vscode from 'vscode';

export async function activate(context: vscode.ExtensionContext): Promise<void> {
  const { createShipSheetPlugin } = await import('../../src/plugin/index.js');
  const disposable = vscode.commands.registerCommand('shipsheet.generate', async () => {
    const folder = vscode.workspace.workspaceFolders?.[0];
    if (!folder) {
      vscode.window.showErrorMessage('ShipSheet: open a folder first.');
      return;
    }
    const plugin = createShipSheetPlugin({ repoPath: folder.uri.fsPath });
    await plugin.init(folder.uri.fsPath);
    const sheet = await plugin.generate();
    const html = plugin.render('html', sheet);
    const panel = vscode.window.createWebviewPanel('shipsheet', 'Ship Sheet', vscode.ViewColumn.One, { enableScripts: true });
    panel.webview.html = html;
  });
  context.subscriptions.push(disposable);
}

export function deactivate(): void {}
