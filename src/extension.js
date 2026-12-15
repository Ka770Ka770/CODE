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
exports.activate = activate;
exports.deactivate = deactivate;
const vscode = __importStar(require("vscode"));
const diagnosticCollection = vscode.languages.createDiagnosticCollection('chineseChars');
function updateDiagnostics(document) {
    const text = document.getText();
    const lines = text.split('\n');
    const diagnostics = [];
    const regex = /[，。；：！？（）【】｛｝“”‘’]/g;
    for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
        const line = lines[lineIdx];
        regex.lastIndex = 0;
        let match;
        while ((match = regex.exec(line)) !== null) {
            const col = match.index;
            const ch = match[0];
            const range = new vscode.Range(new vscode.Position(lineIdx, col), new vscode.Position(lineIdx, col + 1));
            const diag = new vscode.Diagnostic(range, `检测到全角字符 "${ch}"，建议改为半角`, vscode.DiagnosticSeverity.Warning);
            diag.source = 'chinese-checker';
            diagnostics.push(diag);
        }
    }
    console.log('CHECKER RUN:', document.uri.toString(), diagnostics.length);
    console.log('CHINESE_CHECKER_RUN', document.uri.fsPath, 'issues=', diagnostics.length);
    diagnosticCollection.set(document.uri, diagnostics);
}
function activate(context) {
    console.log('=== MY_ACTIVATE_CALLED ===');
    context.subscriptions.push(vscode.workspace.onDidOpenTextDocument(updateDiagnostics), vscode.workspace.onDidChangeTextDocument(e => updateDiagnostics(e.document)), vscode.workspace.onDidCloseTextDocument(doc => diagnosticCollection.delete(doc.uri)));
    vscode.workspace.textDocuments.forEach(updateDiagnostics);
}
function deactivate() {
    diagnosticCollection.clear();
    diagnosticCollection.dispose();
}
//# sourceMappingURL=extension.js.map