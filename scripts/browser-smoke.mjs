import { build } from 'esbuild';
import { chromium } from 'playwright-core';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';

const candidates = [
  process.env.CHROMIUM_PATH,
  '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].filter(Boolean);
const executablePath = candidates.find(p => existsSync(p));
if (!executablePath) {
  console.log('Skipping browser fixture: no Chromium executable found.');
  process.exit(0);
}

await mkdir('validation', { recursive: true });
await build({ entryPoints: ['test/browser-harness.js'], outfile: 'validation/browser-harness.js', bundle: true, platform: 'browser', format: 'iife' });
const browser = await chromium.launch({ executablePath, headless: true, args: ['--no-sandbox'] });
try {
  const page = await browser.newPage({ viewport: { width: 1100, height: 1000 } });
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  const tokens = await readFile('validation/dsh-theme-tokens.css', 'utf8').catch(() => '');
  await page.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>${tokens}
    :root{--dsw-radius-xs:4px;--dsw-radius-sm:8px;--dsw-radius-md:12px;--dsw-radius-lg:16px;--dsw-radius-xl:20px;--dsw-radius-panel:28px;--dsw-font-family:-apple-system,BlinkMacSystemFont,'Segoe UI','PingFang SC',sans-serif;--ds-font-family-code:'SF Mono','JetBrains Mono',Menlo,monospace;--dsw-focus-ring-width:2px;--dsw-focus-ring-color:var(--dsw-alias-state-business-primary);--dsh-button-outline-color:var(--dsw-alias-border-l3);--dsh-hairline-width:0.5px;}
    body{font-family:var(--dsw-font-family);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);padding:24px;margin:0}
    #settings{max-width:760px;margin:0 auto;background:var(--dsw-alias-bg-layer-2);border-radius:var(--dsw-radius-panel);padding:16px 24px}
  </style></head><body><div id="settings"></div><h3>Assistant response fixture</h3><div data-chat-flow-kind="assistant-step" id="answer"></div></body></html>`);
  await page.addScriptTag({ path: 'validation/browser-harness.js' });
  await page.addScriptTag({ path: 'lib/client.js' });
  await page.evaluate(() => window.startHarness());
  await page.waitForTimeout(80);

  // Add two rows by hand, then save and check rendered macros.
  await page.getByRole('button', { name: '+ 添加一行' }).click();
  await page.getByRole('button', { name: '+ 添加一行' }).click();
  await page.getByRole('textbox', { name: '宏名 1' }).fill('\\RR');
  await page.getByRole('textbox', { name: '展开式 1' }).fill('\\mathbb{R}');
  await page.getByRole('textbox', { name: '宏名 2' }).fill('\\vect');
  await page.getByRole('textbox', { name: '展开式 2' }).fill('\\mathbf{#1}');
  await page.getByRole('button', { name: '保存', exact: true }).click();
  await page.locator('[data-dsh-latex-macros-output]').waitFor();
  await page.evaluate(() => document.fonts.ready);
  assert.equal(await page.locator('[data-dsh-latex-macros-output] .katex-display').count(), 1);
  assert.equal(await page.locator('[data-dsh-latex-macros-hidden]').evaluate(e => getComputedStyle(e).display), 'none');
  assert.equal(await page.getByRole('textbox', { name: '宏名 1' }).inputValue(), '\\RR');
  await page.screenshot({ path: 'validation/browser-smoke.png', fullPage: true });

  // Paste LaTeX definitions: one duplicate update, one new parameterized macro, one unsupported definition.
  await page.getByRole('textbox', { name: '粘贴 LaTeX 宏定义' }).fill([
    '\\newcommand{\\RR}{\\mathbb{Q}}',
    '\\newcommand{\\vect}[1]{\\mathbf{#1}}',
    '\\newcommand{\\inner}[2]{\\langle #1,#2\\rangle}',
    '\\newcommand{\\opt}[1][x]{#1}',
  ].join('\n'));
  await page.getByRole('button', { name: '解析并导入' }).click();
  await page.getByText(/已导入 3 个宏（新增 1，覆盖已有宏 2）/).waitFor();
  await page.getByText(/第 4 行.*默认值/).waitFor();
  assert.equal(await page.locator('.lmx-kv-row').count(), 3);
  assert.equal(await page.getByRole('textbox', { name: '展开式 1' }).inputValue(), '\\mathbb{Q}');
  assert.equal(await page.getByRole('textbox', { name: '宏名 3' }).inputValue(), '\\inner');
  assert.equal(await page.getByRole('textbox', { name: '展开式 3' }).inputValue(), '\\langle #1,#2\\rangle');

  // Editing the paste box clears the previous parse feedback; validation blocks saving an invalid key.
  await page.getByRole('textbox', { name: '粘贴 LaTeX 宏定义' }).fill('\\newcommand{\\RR}{\\mathbb{Q}}');
  assert.equal(await page.locator('.lmx-group').nth(1).locator('.lmx-issues').count(), 0);
  await page.getByRole('textbox', { name: '宏名 1' }).fill('RR');
  assert.equal(await page.getByRole('button', { name: '保存', exact: true }).isDisabled(), true);
  await page.getByText(/宏名须为反斜线加英文字母/).waitFor();
  await page.getByRole('textbox', { name: '宏名 1' }).fill('\\RR');
  await page.getByRole('button', { name: '保存', exact: true }).click();
  await page.waitForFunction(() => document.querySelector('[data-dsh-latex-macros-output]')?.textContent.includes('Q'));
  await page.waitForTimeout(80);
  assert.match(await page.locator('[data-dsh-latex-macros-output]').innerHTML(), /mathbb|mathnormal/);
  assert.equal(await page.locator('.lmx-group').nth(1).locator('.lmx-issues').count(), 0);
  assert.equal(await page.getByRole('button', { name: '保存', exact: true }).isDisabled(), true);
  await page.screenshot({ path: 'validation/browser-smoke-imported.png', fullPage: true });

  // Enable switch off restores host rendering; on restores plugin rendering.
  await page.getByRole('switch', { name: '启用宏渲染' }).click();
  await page.waitForFunction(() => document.querySelectorAll('[data-dsh-latex-macros-output]').length === 0);
  await page.getByRole('switch', { name: '启用宏渲染' }).click();
  await page.locator('[data-dsh-latex-macros-output]').waitFor();

  // Unload restores the host DOM and removes injected styles.
  await page.evaluate(() => window.stopPlugin());
  assert.equal(await page.locator('[data-dsh-latex-macros-output]').count(), 0);
  assert.equal(await page.locator('[data-dsh-latex-macros-hidden]').count(), 0);
  assert.deepEqual(errors, []);
  await writeFile('validation/browser-smoke.json', JSON.stringify({
    passed: true,
    browser: await browser.version(),
    scope: 'Isolated Chromium fixture using built plugin, real React/KaTeX, mocked DSH settings/slots. Not full DSH application.',
    checks: [
      'key-value add/edit/save',
      'pasted LaTeX parse/import/preview',
      'invalid key blocks save',
      'simple and parameter macro display',
      'bundled fonts',
      'enable/disable',
      'dispose restore',
    ],
    errors,
  }, null, 2));
  console.log('Browser fixture smoke passed. Not full DSH integration.');
} finally {
  await browser.close();
}
