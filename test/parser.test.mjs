import test from 'node:test';
import assert from 'node:assert/strict';
import { parseLatexMacros } from '../src/parser.js';
import { parseMacros, renderFormula } from '../src/core.js';

test('parses newcommand, renewcommand, providecommand and DeclareRobustCommand', () => {
  const result = parseLatexMacros(String.raw`
    \newcommand{\RR}{\mathbb{R}}
    \renewcommand{\vect}[1]{\mathbf{#1}}
    \providecommand{\inner}[2]{\langle #1, #2 \rangle}
    \DeclareRobustCommand{\eps}{\varepsilon}
  `);
  assert.deepEqual(result.errors, []);
  assert.deepEqual(result.warnings, []);
  assert.deepEqual(result.macros, {
    '\\RR': '\\mathbb{R}',
    '\\vect': '\\mathbf{#1}',
    '\\inner': '\\langle #1, #2 \\rangle',
    '\\eps': '\\varepsilon',
  });
  assert.equal(parseMacros(JSON.stringify(result.macros))['\\RR'], '\\mathbb{R}');
});

test('parses def, gdef and let forms', () => {
  const result = parseLatexMacros(String.raw`
    \def\eps{\varepsilon}
    \gdef\pair#1#2{(#1,#2)}
    \let\half=\frac
    \let\R\mathbb
  `);
  assert.deepEqual(result.errors, []);
  assert.deepEqual(result.macros, {
    '\\eps': '\\varepsilon',
    '\\pair': '(#1,#2)',
    '\\half': '\\frac',
    '\\R': '\\mathbb',
  });
});

test('parses DeclareMathOperator with and without star', () => {
  const result = parseLatexMacros(String.raw`
    \DeclareMathOperator{\rank}{rank}
    \DeclareMathOperator*{\argmax}{arg\,max}
  `);
  assert.deepEqual(result.errors, []);
  assert.deepEqual(result.macros, {
    '\\rank': '\\operatorname{rank}',
    '\\argmax': '\\operatorname*{arg\\,max}',
  });
});

test('handles nested braces, escaped braces, comments and surrounding text', () => {
  const result = parseLatexMacros(String.raw`
    % 这里放我的宏
    以下是自定义宏：
    \newcommand{\nested}{\frac{\sqrt{x}}{2}}
    \newcommand{\brace}{\{x\}}
    \newcommand{\literal}{\text{100\%}}
    \newcommand{\RR}{\mathbb{R}} % 行尾注释
    \newcommand{\foo}[1]{\text{a #1}} % 正文里的 %
    普通文字 \RR 和公式 $x \RR$ 不会被当作定义
  `);
  assert.deepEqual(result.errors, []);
  assert.deepEqual(result.macros, {
    '\\nested': '\\frac{\\sqrt{x}}{2}',
    '\\brace': '\\{x\\}',
    '\\literal': '\\text{100\\%}',
    '\\RR': '\\mathbb{R}',
    '\\foo': '\\text{a #1}',
  });
});

test('normalizes placeholders and literal hashes for KaTeX string macros', () => {
  const result = parseLatexMacros(String.raw`
    \newcommand{\foo}[2]{#1}
    \newcommand{\bar}{a\#1}
    \newcommand{\baz}{a##2}
    \newcommand{\qux}[1]{#1\#2}
    \newcommand{\empty}[1]{}
  `);
  assert.deepEqual(result.errors, []);
  assert.equal(result.macros['\\foo'], '#1\\@secondoftwo{#2}{}');
  assert.equal(result.macros['\\bar'], 'a\\#{}1');
  assert.equal(result.macros['\\baz'], 'a\\#{}2');
  assert.equal(result.macros['\\qux'], '#1\\#{}2');
  assert.equal(result.macros['\\empty'], '\\@secondoftwo{#1}{}');
  const rendered = renderFormula('\\foo{a}{b}', false, parseMacros(JSON.stringify(result.macros)));
  assert.doesNotMatch(rendered, /katex-error/);
  assert.match(renderFormula('\\bar', false, parseMacros(JSON.stringify(result.macros))), /katex/);
});

test('keeps the last definition and warns about earlier duplicates', () => {
  const result = parseLatexMacros('\\newcommand{\\RR}{\\mathbb{R}}\n\\newcommand{\\RR}{\\mathbb{Q}}');
  assert.deepEqual(result.errors, []);
  assert.deepEqual(result.macros, { '\\RR': '\\mathbb{Q}' });
  assert.equal(result.warnings.length, 1);
  assert.match(result.warnings[0].message, /第 1 行.*第 2 行/);
});

test('reports unsupported optional arguments and malformed definitions with line numbers, keeping valid ones', () => {
  const result = parseLatexMacros(String.raw`
    \newcommand{\ok}{x}
    \newcommand{\opt}[1][default]{#1}
    \def\delim#1;{#1}
    \newcommand{\declared}[2]{#1}
    \newcommand{\undeclared}{#2}
    \newcommand{\unclosed}{x
    \newcommand{\next}{y}
  `);
  assert.deepEqual(result.macros, {
    '\\ok': 'x',
    '\\declared': '#1\\@secondoftwo{#2}{}',
    '\\next': 'y',
  });
  assert.equal(result.errors.length, 4);
  assert.equal(result.errors[0].line, 3);
  assert.match(result.errors[0].message, /默认值/);
  assert.equal(result.errors[1].line, 4);
  assert.match(result.errors[1].message, /分隔符/);
  assert.equal(result.errors[2].line, 6);
  assert.equal(result.errors[2].column, 30);
  assert.match(result.errors[2].message, /未声明的参数 #2/);
  assert.equal(result.errors[3].line, 7);
  assert.match(result.errors[3].message, /缺少匹配的 \}/);
});
test('reports undeclared placeholder positions inside the body, including multiline bodies', () => {
  const single = parseLatexMacros(String.raw`\newcommand{\foo}[1]{a #2}`);
  assert.equal(single.errors.length, 1);
  assert.equal(single.errors[0].line, 1);
  assert.equal(single.errors[0].column, 24);
  const multi = parseLatexMacros('\\newcommand{\\foo}[1]{\n  x #2\n}');
  assert.equal(multi.errors.length, 1);
  assert.equal(multi.errors[0].line, 2);
  assert.equal(multi.errors[0].column, 5);
});

test('reports unsupported document-command definitions and environments', () => {
  const result = parseLatexMacros(String.raw`
    \newcommand{\ok}{x}
    \NewDocumentCommand{\foo}{m}{#1}
    \newenvironment{myenv}{a}{b}
    \newcommand{\after}{y}
  `);
  assert.deepEqual(result.macros, { '\\ok': 'x', '\\after': 'y' });
  assert.equal(result.errors.length, 2);
  assert.match(result.errors[0].message, /NewDocumentCommand/);
  assert.match(result.errors[1].message, /环境定义/);
});

test('parsed macros render simple, parameter and operator definitions', () => {
  const result = parseLatexMacros(String.raw`
    \newcommand{\RR}{\mathbb{R}}
    \newcommand{\vect}[1]{\mathbf{#1}}
    \DeclareMathOperator*{\argmax}{arg\,max}
  `);
  const macros = parseMacros(JSON.stringify(result.macros));
  assert.match(renderFormula('x \\in \\RR', false, macros), /mathbb|mathnormal/);
  assert.match(renderFormula('\\vect{x}', false, macros), /mathbf/);
  const operator = renderFormula('\\argmax_{x}', true, macros);
  assert.match(operator, /op-limits/);
});

test('empty or definition-free input returns an empty result without errors', () => {
  assert.deepEqual(parseLatexMacros(''), { macros: {}, errors: [], warnings: [] });
  assert.deepEqual(parseLatexMacros('just some text'), { macros: {}, errors: [], warnings: [] });
  assert.deepEqual(parseLatexMacros('$x + y$'), { macros: {}, errors: [], warnings: [] });
});
