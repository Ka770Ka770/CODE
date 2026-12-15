import * as vscode from 'vscode';

const FULLWIDTH_PUNCT = /[\u3000-\u303F\uFF00-\uFFEF\u2018\u2019\u201C\u201D\u2014\u2026]/g;

const SUGGEST_MAP: Record<string, string> = {
  '，': ',', '。': '.', '；': ';', '：': ':', '！': '!', '？': '?',
  '（': '(', '）': ')', '【': '[', '】': ']', '｛': '{', '｝': '}',
  '“': '"', '”': '"', '‘': "'", '’': "'", '、': ',',
  '＝': '=', '＋': '+', '－': '-', '＊': '*', '／': '/', '＜': '<', '＞': '>',
  '　': ' ', '￥': '$', '｜': '|', '～': '~', '·': '`', '《': '<', '》': '>',
  '「': '[', '」': ']', '『': '[', '』': ']', '—': '-', '…': '...',
};

const diagnosticCollection = vscode.languages.createDiagnosticCollection('chineseChars');

function findLineCommentStart(line: string, languageId: string, inBlock: boolean): number {
  if (inBlock) return -1;
  const markers: Record<string, string[]> = {
    javascript: ['//'], typescript: ['//'], javascriptreact: ['//'], typescriptreact: ['//'],
    python: ['#'], ruby: ['#'], shellscript: ['#'], yaml: ['#'],
    c: ['//'], cpp: ['//'], java: ['//'], csharp: ['//'], go: ['//'], rust: ['//'],
    sql: ['--'], lua: ['--'], haskell: ['--'],
  };
  const list = markers[languageId] ?? ['//', '#'];
  let earliest = -1;
  for (const m of list) {
    const idx = line.indexOf(m);
    if (idx !== -1 && (earliest === -1 || idx < earliest)) earliest = idx;
  }
  return earliest;
}

function isInsideString(line: string, col: number): boolean {
  let single = 0, double = 0, backtick = 0, escaped = false;
  for (let i = 0; i < col; i++) {
    const c = line[i];
    if (escaped) { escaped = false; continue; }
    if (c === '\\') { escaped = true; continue; }
    if (c === "'") single++;
    else if (c === '"') double++;
    else if (c === '`') backtick++;
  }
  return (single % 2 === 1) || (double % 2 === 1) || (backtick % 2 === 1);
}

function updateDiagnostics(document: vscode.TextDocument) {
  const config = vscode.workspace.getConfiguration('chineseChecker');
  const checkComments = config.get<boolean>('checkComments', false);
  const checkStrings = config.get<boolean>('checkStrings', true);

  const text = document.getText();
  const lines = text.split('\n');
  const diagnostics: vscode.Diagnostic[] = [];
  let inBlockComment = false;

  for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
    const line = lines[lineIdx];
    const lineCommentStart = findLineCommentStart(line, document.languageId, inBlockComment);

    FULLWIDTH_PUNCT.lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = FULLWIDTH_PUNCT.exec(line)) !== null) {
      const col = match.index;
      const ch = match[0];

      const inComment = inBlockComment || (lineCommentStart !== -1 && col >= lineCommentStart);
      if (inComment && !checkComments) continue;

      const inString = isInsideString(line, col);
      if (inString && !checkStrings) continue;

      const range = new vscode.Range(
        new vscode.Position(lineIdx, col),
        new vscode.Position(lineIdx, col + 1)
      );
      const suggestion = SUGGEST_MAP[ch];
      const msg = suggestion
        ? `检测到全角字符 "${ch}"，建议改为半角 "${suggestion}"`
        : `检测到中文标点 "${ch}"，请确认是否应使用英文符号`;

      const diag = new vscode.Diagnostic(range, msg, vscode.DiagnosticSeverity.Warning);
      diag.source = 'chinese-checker';
      diag.code = 'fullwidth-char';
      diagnostics.push(diag);
    }

    if (inBlockComment) {
      const endIdx = line.indexOf('*/');
      if (endIdx !== -1) inBlockComment = false;
    } else {
      const startIdx = line.indexOf('/*');
      const endIdx = line.indexOf('*/', startIdx + 2);
      if (startIdx !== -1 && endIdx === -1) inBlockComment = true;
    }
  }

  diagnosticCollection.set(document.uri, diagnostics);
}

class FixProvider implements vscode.CodeActionProvider {
  static readonly metadata: vscode.CodeActionProviderMetadata = {
    providedCodeActionKinds: [vscode.CodeActionKind.QuickFix]
  };

  provideCodeActions(
    document: vscode.TextDocument,
    range: vscode.Range | vscode.Selection,
    context: vscode.CodeActionContext
  ): vscode.CodeAction[] {
    const actions: vscode.CodeAction[] = [];
    const diagnostics = Array.isArray(context?.diagnostics) ? context.diagnostics : [];

    for (const diag of diagnostics) {
      if (diag.code !== 'fullwidth-char') continue;

      const ch = document.getText(diag.range);
      const replacement = SUGGEST_MAP[ch];
      if (!replacement) continue;

      const fix = new vscode.CodeAction(`替换为 "${replacement}"`, vscode.CodeActionKind.QuickFix);
      fix.edit = new vscode.WorkspaceEdit();
      fix.edit.replace(document.uri, diag.range, replacement);
      fix.diagnostics = [diag];
      actions.push(fix);
    }

    return actions;
  }
}

async function fixAllInDocument() {
  const editor = vscode.window.activeTextEditor;
  if (!editor) {
    vscode.window.showInformationMessage('没有打开的编辑器');
    return;
  }

  const document = editor.document;
  const config = vscode.workspace.getConfiguration('chineseChecker');
  const checkComments = config.get<boolean>('checkComments', false);
  const checkStrings = config.get<boolean>('checkStrings', true);

  const text = document.getText();
  const lines = text.split('\n');
  const edits: vscode.TextEdit[] = [];
  let inBlockComment = false;
  let offset = 0;

  for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
    const line = lines[lineIdx];
    const lineCommentStart = findLineCommentStart(line, document.languageId, inBlockComment);

    FULLWIDTH_PUNCT.lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = FULLWIDTH_PUNCT.exec(line)) !== null) {
      const col = match.index;
      const ch = match[0];
      const replacement = SUGGEST_MAP[ch];
      if (!replacement) continue;

      const inComment = inBlockComment || (lineCommentStart !== -1 && col >= lineCommentStart);
      if (inComment && !checkComments) continue;

      const inString = isInsideString(line, col);
      if (inString && !checkStrings) continue;

      const startPos = document.positionAt(offset + col);
      const endPos = document.positionAt(offset + col + ch.length);
      edits.push(vscode.TextEdit.replace(new vscode.Range(startPos, endPos), replacement));
    }

    if (inBlockComment) {
      const endIdx = line.indexOf('*/');
      if (endIdx !== -1) inBlockComment = false;
    } else {
      const startIdx = line.indexOf('/*');
      const endIdx = line.indexOf('*/', startIdx + 2);
      if (startIdx !== -1 && endIdx === -1) inBlockComment = true;
    }

    offset += line.length + 1;
  }

  if (edits.length === 0) {
    vscode.window.showInformationMessage('未发现可替换的全角字符');
    return;
  }

  const workspaceEdit = new vscode.WorkspaceEdit();
  workspaceEdit.set(document.uri, edits);

  const success = await vscode.workspace.applyEdit(workspaceEdit);
  if (success) {
    vscode.window.showInformationMessage(`已替换 ${edits.length} 个全角字符`);
  } else {
    vscode.window.showErrorMessage('批量替换失败');
  }
}

export function activate(context: vscode.ExtensionContext) {
  console.log('=== MY_ACTIVATE_CALLED ===');
  context.subscriptions.push(
    vscode.workspace.onDidOpenTextDocument(updateDiagnostics),
    vscode.workspace.onDidChangeTextDocument(e => updateDiagnostics(e.document)),
    vscode.workspace.onDidCloseTextDocument(doc => diagnosticCollection.delete(doc.uri)),
    vscode.languages.registerCodeActionsProvider(
      { scheme: 'file' },
      new FixProvider(),
      FixProvider.metadata
    ),
    vscode.commands.registerCommand('chineseChecker.fixAll', fixAllInDocument)
  );
  vscode.workspace.textDocuments.forEach(updateDiagnostics);
}

export function deactivate() {
  diagnosticCollection.clear();
  diagnosticCollection.dispose();
}