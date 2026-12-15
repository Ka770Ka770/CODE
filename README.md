# Chinese Char Checker

检测代码中的全角标点和中文字符，提供波浪线提示、单处快速修复和全文批量替换。

## 功能

- 检测全角标点并显示黄色波浪线
- 悬停提示建议替换的半角字符
- 单处快速修复（Ctrl+.）
- 全文批量替换（Ctrl+Alt+.）
- 可配置是否检查注释和字符串

## 扩展设置

- `chineseChecker.checkComments`：是否检查注释中的中文字符，默认 `false`
- `chineseChecker.checkStrings`：是否检查字符串中的全角标点，默认 `true`

## 使用

打开任意代码文件，输入全角标点（如 `，`、`（`、`）`），会出现警告波浪线。将光标移到全角字符上按 `Ctrl+.` 可单处替换；按 `Ctrl+Alt+.` 可全文替换。
