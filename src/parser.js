const DEFINITION_COMMANDS = new Set([
  '\\newcommand',
  '\\renewcommand',
  '\\providecommand',
  '\\DeclareRobustCommand',
  '\\def',
  '\\gdef',
  '\\edef',
  '\\xdef',
  '\\DeclareMathOperator',
  '\\let',
]);

export const SUPPORTED_DEFINITIONS = [
  '\\newcommand',
  '\\renewcommand',
  '\\providecommand',
  '\\DeclareRobustCommand',
  '\\def',
  '\\gdef',
  '\\edef',
  '\\xdef',
  '\\DeclareMathOperator',
  '\\let',
];

const UNSUPPORTED_COMMANDS = new Map([
  ['\\NewDocumentCommand', '暂不支持 \\NewDocumentCommand；请改写为 \\newcommand{\\名字}[参数个数]{展开式}。'],
  ['\\RenewDocumentCommand', '暂不支持 \\RenewDocumentCommand；请改写为 \\renewcommand{\\名字}[参数个数]{展开式}。'],
  ['\\ProvideDocumentCommand', '暂不支持 \\ProvideDocumentCommand；请改写为 \\providecommand{\\名字}[参数个数]{展开式}。'],
  ['\\DeclareDocumentCommand', '暂不支持 \\DeclareDocumentCommand；请改写为 \\newcommand{\\名字}[参数个数]{展开式}。'],
  ['\\DeclarePairedDelimiter', '暂不支持 \\DeclarePairedDelimiter；请用 \\newcommand 写出完整展开式。'],
  ['\\newenvironment', '暂不支持环境定义；这里只导入公式中使用的宏。'],
  ['\\renewenvironment', '暂不支持环境定义；这里只导入公式中使用的宏。'],
  ['\\newtheorem', '暂不支持定理环境定义；这里只导入公式中使用的宏。'],
  ['\\NewDocumentEnvironment', '暂不支持环境定义；这里只导入公式中使用的宏。'],
  ['\\RenewDocumentEnvironment', '暂不支持环境定义；这里只导入公式中使用的宏。'],
  ['\\ProvideDocumentEnvironment', '暂不支持环境定义；这里只导入公式中使用的宏。'],
  ['\\DeclareDocumentEnvironment', '暂不支持环境定义；这里只导入公式中使用的宏。'],
  ['\\DeclarePairedDelimiterX', '暂不支持 \\DeclarePairedDelimiterX；请用 \\newcommand 写出完整展开式。'],
  ['\\newcommandx', '暂不支持 \\newcommandx；请改写为 \\newcommand{\\名字}[参数个数]{展开式}。'],
  ['\\renewcommandx', '暂不支持 \\renewcommandx；请改写为 \\renewcommand{\\名字}[参数个数]{展开式}。'],
  ['\\providecommandx', '暂不支持 \\providecommandx；请改写为 \\providecommand{\\名字}[参数个数]{展开式}。'],
]);

const MACRO_NAME = /^\\[A-Za-z]+$/;

function validateExpansion(name, expansion, line, column) {
  if (typeof expansion !== 'string') {
    throw new MacroParseError(`${name} 的展开式无效`, line, column);
  }
  return expansion;
}

class MacroParseError extends Error {
  constructor(message, line, column) {
    super(message);
    this.name = 'MacroParseError';
    this.line = line;
    this.column = column;
  }
}

class Scanner {
  constructor(source) {
    this.source = source;
    this.i = 0;
    this.line = 1;
    this.column = 1;
    this.lineStarts = [0];
    for (let index = 0; index < source.length; index++) {
      if (source[index] === '\n') this.lineStarts.push(index + 1);
    }
  }

  get eof() {
    return this.i >= this.source.length;
  }

  peek(offset = 0) {
    return this.source[this.i + offset];
  }

  advance() {
    const ch = this.source[this.i++];
    if (ch === '\n') {
      this.line++;
      this.column = 1;
    } else {
      this.column++;
    }
    return ch;
  }

  fail(message, line = this.line, column = this.column) {
    throw new MacroParseError(message, line, column);
  }

  skipSpace() {
    while (!this.eof) {
      const ch = this.peek();
      if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n' || ch === '\f') {
        this.advance();
        continue;
      }
      if (ch === '%') {
        while (!this.eof && this.peek() !== '\n') this.advance();
        if (!this.eof) this.advance();
        continue;
      }
      break;
    }
  }

  skipToNextLine() {
    while (!this.eof && this.peek() !== '\n') this.advance();
    if (!this.eof) this.advance();
  }

  recoverAfter(line) {
    if (line >= this.lineStarts.length) {
      this.i = this.source.length;
      this.line = this.lineStarts.length;
      this.column = 1;
      return;
    }
    this.i = this.lineStarts[line];
    this.line = line + 1;
    this.column = 1;
  }

  readControlSequence() {
    const line = this.line;
    const column = this.column;
    if (this.peek() !== '\\') this.fail('应为 LaTeX 命令', line, column);
    let text = this.advance();
    if (this.eof) this.fail('反斜线后缺少命令名', line, column);
    if (/[A-Za-z]/.test(this.peek())) {
      while (!this.eof && /[A-Za-z]/.test(this.peek())) text += this.advance();
    } else {
      text += this.advance();
    }
    return text;
  }

  readGroup() {
    const line = this.line;
    const column = this.column;
    if (this.peek() !== '{') this.fail('缺少 {', line, column);
    this.advance();
    let depth = 1;
    let value = '';
    while (!this.eof) {
      const ch = this.peek();
      if (ch === '\\') {
        const escapeLine = this.line;
        const escapeColumn = this.column;
        value += this.advance();
        if (this.eof) this.fail('反斜线后缺少字符', escapeLine, escapeColumn);
        if (/[A-Za-z]/.test(this.peek())) {
          while (!this.eof && /[A-Za-z]/.test(this.peek())) value += this.advance();
        } else {
          value += this.advance();
        }
        continue;
      }
      if (ch === '%') {
        while (!this.eof && this.peek() !== '\n') this.advance();
        if (!this.eof) this.advance();
        continue;
      }
      if (ch === '{') {
        depth++;
        value += this.advance();
        continue;
      }
      if (ch === '}') {
        depth--;
        if (depth === 0) {
          this.advance();
          return value;
        }
        value += this.advance();
        continue;
      }
      value += this.advance();
    }
    this.fail('缺少匹配的 }', line, column);
  }

  readBracket() {
    const line = this.line;
    const column = this.column;
    if (this.peek() !== '[') this.fail('缺少 [', line, column);
    this.advance();
    let value = '';
    while (!this.eof) {
      const ch = this.peek();
      if (ch === ']') {
        this.advance();
        return value;
      }
      if (ch === '{') {
        value += this.readGroup();
        continue;
      }
      if (ch === '\\') {
        value += this.advance();
        if (!this.eof) value += this.advance();
        continue;
      }
      value += this.advance();
    }
    this.fail('缺少匹配的 ]', line, column);
  }

  readMacroName(allowBraces = true) {
    this.skipSpace();
    const line = this.line;
    const column = this.column;
    let name;
    if (allowBraces && this.peek() === '{') name = this.readGroup().trim();
    else if (this.peek() === '\\') name = this.readControlSequence();
    else this.fail('缺少宏名（例如 {\\RR} 或 \\RR）', line, column);
    if (!MACRO_NAME.test(name)) this.fail(`宏名 ${name || '（空）'} 无效：仅支持反斜线加英文字母`, line, column);
    return name;
  }
}

function normalizeBody(body, numArgs, line, column) {
  let result = '';
  const used = new Set();
  let cursor = 0;
  let currentLine = line;
  let currentColumn = column;
  const consume = end => {
    for (; cursor < end; cursor++) {
      if (body[cursor] === '\n') {
        currentLine++;
        currentColumn = 1;
      } else {
        currentColumn++;
      }
    }
  };
  for (let i = 0; i < body.length;) {
    const ch = body[i];
    if (ch === '\\') {
      if (body[i + 1] === '#') {
        result += '\\#';
        i += 2;
        if (i < body.length && /[1-9]/.test(body[i])) result += '{}';
        consume(i);
        continue;
      }
      if (i + 1 < body.length && /[A-Za-z]/.test(body[i + 1])) {
        let end = i + 1;
        while (end < body.length && /[A-Za-z]/.test(body[end])) end++;
        result += body.slice(i, end);
        i = end;
      } else {
        result += body.slice(i, i + 2);
        i += 2;
      }
      consume(i);
      continue;
    }
    if (ch === '#') {
      const next = body[i + 1];
      if (next === '#') {
        result += '\\#';
        i += 2;
        if (i < body.length && /[1-9]/.test(body[i])) result += '{}';
        consume(i);
        continue;
      }
      if (next && /[1-9]/.test(next)) {
        const number = Number(next);
        if (number > numArgs) {
          throw new MacroParseError(`使用了未声明的参数 #${number}（已声明 ${numArgs} 个参数）`, currentLine, currentColumn);
        }
        used.add(number);
        result += `#${next}`;
        i += 2;
        consume(i);
        continue;
      }
      throw new MacroParseError('宏定义中的 # 后必须是 1-9 的数字；字面 # 请写成 \\#', currentLine, currentColumn);
    }
    result += ch;
    i++;
    consume(i);
  }
  // KaTeX 的字符串宏按 #1、#2… 是否出现来推断参数个数。声明了但正文未使用的
  // 参数用内置的 \@secondoftwo 消费掉，避免调用时把多余参数留在公式里。
  for (let number = 1; number <= numArgs; number++) {
    if (!used.has(number)) result += `\\@secondoftwo{#${number}}{}`;
  }
  return result;
}

function escapeLiteralHashes(text) {
  let result = '';
  for (let i = 0; i < text.length;) {
    const ch = text[i];
    if (ch === '\\') {
      if (text[i + 1] === '#') {
        result += '\\#';
        i += 2;
        if (i < text.length && /[1-9]/.test(text[i])) result += '{}';
        continue;
      }
      result += text.slice(i, i + 2);
      i += 2;
      continue;
    }
    if (ch === '#') {
      result += '\\#';
      i++;
      if (i < text.length && /[1-9]/.test(text[i])) result += '{}';
      continue;
    }
    result += ch;
    i++;
  }
  return result;
}

function parseNewCommand(scanner) {
  scanner.skipSpace();
  if (scanner.peek() === '*') scanner.advance();
  const name = scanner.readMacroName();
  scanner.skipSpace();
  let numArgs = 0;
  if (scanner.peek() === '[') {
    const line = scanner.line;
    const column = scanner.column;
    const raw = scanner.readBracket().trim();
    if (!/^\d+$/.test(raw)) scanner.fail(`参数个数应为 0-9 的数字，得到 ${raw || '（空）'}`, line, column);
    numArgs = Number(raw);
    if (numArgs > 9) scanner.fail('参数个数最多为 9', line, column);
    scanner.skipSpace();
    if (scanner.peek() === '[') {
      scanner.fail('暂不支持带默认值的可选参数', scanner.line, scanner.column);
    }
  }
  scanner.skipSpace();
  const line = scanner.line;
  const column = scanner.column;
  if (scanner.peek() !== '{') scanner.fail('缺少宏定义主体（应为 { ... }）', line, column);
  const bodyLine = scanner.line;
  const bodyColumn = scanner.column;
  const body = scanner.readGroup();
  return {
    name,
    expansion: validateExpansion(name, normalizeBody(body, numArgs, bodyLine, bodyColumn + 1), bodyLine, bodyColumn),
  };
}

function parseDef(scanner) {
  scanner.skipSpace();
  const name = scanner.readMacroName(false);
  let numArgs = 0;
  while (true) {
    scanner.skipSpace();
    if (scanner.eof) scanner.fail('宏定义缺少主体 { ... }', scanner.line, scanner.column);
    if (scanner.peek() === '{') break;
    if (scanner.peek() === '#') {
      const next = scanner.peek(1);
      if (!next || !/[1-9]/.test(next)) {
        scanner.fail('\\def 的参数应写作 #1、#2 等', scanner.line, scanner.column);
      }
      if (Number(next) !== numArgs + 1) {
        scanner.fail('参数编号必须从 #1 开始并按顺序递增', scanner.line, scanner.column);
      }
      const before = scanner.line;
      const beforeColumn = scanner.column;
      numArgs++;
      scanner.advance();
      scanner.advance();
      if (!scanner.eof && scanner.peek() !== '{' && scanner.peek() !== '#' && !/\s/.test(scanner.peek())) {
        scanner.fail(
          scanner.peek() === '='
            ? '\\def 的参数定义不支持 = 分隔符，请改写为无分隔符参数'
            : '暂不支持带分隔符的参数定义（例如 #1;），请改写为无分隔符参数',
          before,
          beforeColumn,
        );
      }
      if (numArgs > 9) scanner.fail('参数个数最多为 9', scanner.line, scanner.column);
      continue;
    }
    if (scanner.peek() === '=') {
      scanner.fail('\\def 的参数定义不支持 = 分隔符，请改写为无分隔符参数', scanner.line, scanner.column);
    }
    scanner.fail('暂不支持带分隔符的参数定义（例如 #1;），请改写为无分隔符参数', scanner.line, scanner.column);
  }
  const bodyLine = scanner.line;
  const bodyColumn = scanner.column;
  const body = scanner.readGroup();
  return {
    name,
    expansion: validateExpansion(name, normalizeBody(body, numArgs, bodyLine, bodyColumn + 1), bodyLine, bodyColumn),
  };
}

function parseOperator(scanner) {
  scanner.skipSpace();
  let starred = false;
  if (scanner.peek() === '*') {
    starred = true;
    scanner.advance();
  }
  const name = scanner.readMacroName();
  scanner.skipSpace();
  const line = scanner.line;
  const column = scanner.column;
  if (scanner.peek() !== '{') scanner.fail('\\DeclareMathOperator 缺少 {运算符名称}', line, column);
  const text = escapeLiteralHashes(scanner.readGroup().trim());
  return {
    name,
    expansion: validateExpansion(name, `\\operatorname${starred ? '*' : ''}{${text}}`, line, column),
  };
}

function parseLet(scanner) {
  scanner.skipSpace();
  const name = scanner.readMacroName(false);
  scanner.skipSpace();
  if (scanner.peek() === '=') scanner.advance();
  scanner.skipSpace();
  const line = scanner.line;
  const column = scanner.column;
  if (scanner.eof) scanner.fail('\\let 缺少目标命令', line, column);
  let target;
  if (scanner.peek() === '\\') {
    target = scanner.readControlSequence();
  } else {
    const ch = scanner.advance();
    if (ch === '{' || ch === '}' || ch === '%' || ch === '#' || /\s/.test(ch)) {
      scanner.fail('\\let 的目标仅支持命令或单个字符', line, column);
    }
    target = ch;
  }
  return { name, expansion: validateExpansion(name, target, line, column) };
}

/**
 * Parse pasted LaTeX macro definitions into the plugin's string-macro map.
 * Valid definitions are returned even when other definitions fail.
 */
export function parseLatexMacros(source) {
  const text = typeof source === 'string' ? source : String(source ?? '');
  const scanner = new Scanner(text);
  const macros = {};
  const errors = [];
  const warnings = [];
  const definedLines = new Map();

  while (!scanner.eof) {
    scanner.skipSpace();
    if (scanner.eof) break;
    // 定义之外的普通文字、注释和公式直接跳过；只提取宏定义。
    if (scanner.peek() !== '\\') {
      scanner.advance();
      continue;
    }
    const startLine = scanner.line;
    const startColumn = scanner.column;
    let command;
    try {
      command = scanner.readControlSequence();
    } catch (error) {
      if (error instanceof MacroParseError) {
        errors.push({ line: error.line, column: error.column, message: error.message });
        continue;
      }
      throw error;
    }
    if (UNSUPPORTED_COMMANDS.has(command)) {
      errors.push({
        line: startLine,
        column: startColumn,
        message: UNSUPPORTED_COMMANDS.get(command),
      });
      scanner.recoverAfter(startLine);
      continue;
    }
    if (!DEFINITION_COMMANDS.has(command)) continue;

    try {
      let definition;
      if (command === '\\newcommand' || command === '\\renewcommand' || command === '\\providecommand' || command === '\\DeclareRobustCommand') {
        definition = parseNewCommand(scanner);
      } else if (command === '\\def' || command === '\\gdef' || command === '\\edef' || command === '\\xdef') {
        definition = parseDef(scanner);
      } else if (command === '\\DeclareMathOperator') {
        definition = parseOperator(scanner);
      } else {
        definition = parseLet(scanner);
      }

      if (command === '\\edef' || command === '\\xdef') {
        warnings.push({
          line: startLine,
          column: startColumn,
          message: `${command} 已按普通定义导入，未执行定义时展开。`,
        });
      }
      if (Object.prototype.hasOwnProperty.call(macros, definition.name)) {
        warnings.push({
          line: startLine,
          column: startColumn,
          message: `${definition.name} 在第 ${definedLines.get(definition.name)} 行已定义，将使用第 ${startLine} 行的定义。`,
        });
      }
      macros[definition.name] = definition.expansion;
      definedLines.set(definition.name, startLine);
    } catch (error) {
      if (error instanceof MacroParseError) {
        errors.push({ line: error.line, column: error.column, message: error.message });
        scanner.recoverAfter(startLine);
      } else {
        throw error;
      }
    }
  }

  return { macros, errors, warnings };
}
