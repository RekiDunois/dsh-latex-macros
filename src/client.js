import React from 'react';
import { mountFormulaDisplay, parseLatexMacros, parseMacros, SUPPORTED_DEFINITIONS } from './core.js';
import katexCss from './katex-style.js';

export const inject = ['slots', 'configForms'];

const uiCss = `
.lmx-page {
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding: 8px 0 24px;
  color: var(--dsw-alias-label-primary);
  font-size: 14px;
  line-height: 22px;
}
.lmx-title {
  margin: 0;
  font-size: 18px;
  line-height: 28px;
  font-weight: 500;
}
.lmx-lead {
  margin: -8px 0 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 13px;
  line-height: 20px;
}
.lmx-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}
.lmx-group-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
}
.lmx-group-title {
  margin: 0;
  font-size: 13px;
  line-height: 22px;
  font-weight: 500;
}
.lmx-count {
  color: var(--dsw-alias-label-tertiary);
  font-size: 12px;
  line-height: 18px;
}
.lmx-card {
  min-width: 0;
  border: 0.5px solid var(--dsw-alias-settings-card-stroke, var(--dsw-alias-border-l4));
  border-radius: var(--dsw-radius-xl);
  background: var(--dsw-alias-settings-card-fill, var(--dsw-alias-bg-layer-2));
}
.lmx-card-padded {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 14px 16px;
}
.lmx-toggle-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 12px 16px;
}
.lmx-toggle-label {
  font-size: 14px;
  line-height: 22px;
}
.lmx-hint {
  margin: 0;
  color: var(--dsw-alias-label-tertiary);
  font-size: 12px;
  line-height: 18px;
}
.lmx-hint-inline {
  color: var(--dsw-alias-label-tertiary);
  font-size: 12px;
  line-height: 18px;
}
.lmx-switch {
  box-sizing: border-box;
  position: relative;
  flex: 0 0 auto;
  width: 36px;
  height: 20px;
  padding: 2px;
  border: 0;
  border-radius: 999px;
  corner-shape: round;
  background: var(--dsw-alias-border-l3);
  cursor: pointer;
}
.lmx-switch[aria-checked="true"] {
  background: var(--dsw-alias-brand-primary);
}
.lmx-switch:disabled {
  cursor: default;
  opacity: 0.5;
}
.lmx-switch:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: 2px;
}
.lmx-switch-thumb {
  display: block;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  corner-shape: round;
  background: var(--dsw-alias-label-primary-foreground);
  transition: transform 120ms ease;
}
.lmx-switch[aria-checked="false"] .lmx-switch-thumb {
  background: var(--dsw-alias-switch-thumb, var(--dsw-alias-label-primary-foreground));
}
.lmx-switch[aria-checked="true"] .lmx-switch-thumb {
  transform: translateX(16px);
}
.lmx-kv-head {
  display: grid;
  grid-template-columns: minmax(96px, 0.75fr) minmax(0, 1.5fr) 30px;
  gap: 8px;
  padding: 10px 16px 6px;
  color: var(--dsw-alias-label-tertiary);
  font-size: 12px;
  line-height: 18px;
}
.lmx-kv-row {
  display: grid;
  grid-template-columns: minmax(96px, 0.75fr) minmax(0, 1.5fr) 30px;
  gap: 8px;
  align-items: start;
  padding: 8px 16px;
  border-top: 0.5px solid var(--dsw-alias-border-l2);
}
.lmx-kv-head + .lmx-kv-row {
  border-top: none;
}
.lmx-input,
.lmx-textarea {
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  border: 0.5px solid var(--dsw-alias-border-l4);
  border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-bg-layer-3);
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 13px;
  line-height: 1.5;
}
.lmx-input {
  height: 34px;
  padding: 0 12px;
}
.lmx-textarea {
  display: block;
  padding: 8px 12px;
  font-family: var(--ds-font-family-code, monospace);
  resize: vertical;
}
.lmx-input-name,
.lmx-input-expansion {
  font-family: var(--ds-font-family-code, monospace);
}
.lmx-input::placeholder,
.lmx-textarea::placeholder {
  color: var(--dsw-alias-label-tertiary);
}
.lmx-input:focus-visible,
.lmx-textarea:focus-visible {
  outline: none;
  border-color: var(--dsw-alias-state-business-primary);
}
.lmx-input:disabled,
.lmx-textarea:disabled {
  color: var(--dsw-alias-label-tertiary);
  cursor: default;
}
.lmx-input[aria-invalid="true"] {
  border-color: var(--dsw-alias-state-error-primary);
}
.lmx-icon-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 34px;
  padding: 0;
  border: 0;
  border-radius: var(--dsw-radius-sm);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font-size: 18px;
  line-height: 1;
  cursor: pointer;
}
.lmx-icon-button:hover:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-primary);
}
.lmx-icon-button:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: 1px;
}
.lmx-icon-button:disabled {
  opacity: 0.4;
  cursor: default;
}
.lmx-row-errors {
  grid-column: 1 / -1;
  margin: 0;
  color: var(--dsw-alias-state-error-primary);
  font-size: 12px;
  line-height: 18px;
}
.lmx-empty {
  margin: 0;
  padding: 14px 16px 10px;
  color: var(--dsw-alias-label-tertiary);
  font-size: 13px;
  line-height: 20px;
}
.lmx-row-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px 12px;
  border-top: 0.5px solid var(--dsw-alias-border-l2);
}
.lmx-button {
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  height: 28px;
  padding: 0 10px;
  border: 0.5px solid transparent;
  border-radius: var(--dsw-radius-sm);
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 12px;
  line-height: 18px;
  cursor: pointer;
}
.lmx-button:hover:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-hover);
}
.lmx-button:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: 1px;
}
.lmx-button:disabled {
  opacity: 0.4;
  cursor: default;
}
.lmx-outline {
  border-color: var(--dsw-alias-border-l3);
}
.lmx-inline-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.lmx-status {
  margin: 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
}
.lmx-status-error {
  color: var(--dsw-alias-state-error-primary);
}
.lmx-status-warning {
  color: var(--dsw-alias-label-secondary);
}
.lmx-status > p {
  color: inherit;
}
.lmx-issues {
  margin: 6px 0 0;
  padding-left: 18px;
  color: var(--dsw-alias-state-error-primary);
  font-size: 12px;
  line-height: 18px;
}
.lmx-warnings {
  margin: 6px 0 0;
  padding-left: 18px;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
}
.lmx-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  padding-top: 4px;
}
.lmx-save {
  appearance: none;
  border: 1px solid transparent;
  border-radius: var(--dsw-radius-md);
  padding: 5px 14px;
  font: inherit;
  font-size: 13px;
  line-height: 1.5;
  cursor: pointer;
  background: var(--dsw-alias-label-primary);
  color: var(--dsw-alias-bg-layer-3);
}
.lmx-save:hover:not(:disabled) {
  opacity: 0.88;
}
.lmx-save:disabled {
  opacity: 0.4;
  cursor: default;
}
.lmx-save:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: 1px;
}
.lmx-dirty {
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
}
`;

let nextRowId = 0;
function makeRow(name = '', expansion = '') {
  nextRowId += 1;
  return { id: nextRowId, name, expansion };
}

function loadRows(macrosJson) {
  let value;
  try {
    value = JSON.parse(macrosJson || '{}');
  } catch {
    return { rows: [], error: '当前保存的宏配置不是有效 JSON，列表为空；保存后会替换它。' };
  }
  if (!value || Array.isArray(value) || typeof value !== 'object') {
    return { rows: [], error: '当前保存的宏配置不是对象，列表为空；保存后会替换它。' };
  }
  const rows = Object.entries(value).map(([name, expansion]) =>
    makeRow(name, typeof expansion === 'string' ? expansion : ''));
  return { rows, error: '' };
}

function validateRows(rows) {
  const errors = [];
  const seen = new Map();
  const macros = {};
  for (let index = 0; index < rows.length; index++) {
    const name = rows[index].name.trim();
    const expansion = rows[index].expansion;
    if (!name && !expansion.trim()) continue;
    let invalid = false;
    if (!name) {
      errors.push({ index, field: 'name', message: '宏名不能为空。' });
      invalid = true;
    } else if (!/^\\[A-Za-z]+$/.test(name)) {
      errors.push({ index, field: 'name', message: '宏名须为反斜线加英文字母，例如 \\RR。' });
      invalid = true;
    } else if (seen.has(name)) {
      errors.push({ index, field: 'name', message: `宏名 ${name} 与第 ${seen.get(name) + 1} 行重复。` });
      invalid = true;
    }
    if (!expansion.trim()) {
      errors.push({ index, field: 'expansion', message: '展开式不能为空。' });
      invalid = true;
    }
    if (invalid) continue;
    seen.set(name, index);
    macros[name] = expansion;
  }
  return { json: JSON.stringify(macros, null, 2), errors, count: seen.size };
}

export function apply(ctx) {
  const form = ctx.configForms.get('latex-macros');
  const style = document.createElement('style');
  style.textContent = katexCss;
  document.head.append(style);
  const uiStyle = document.createElement('style');
  uiStyle.textContent = uiCss;
  document.head.append(uiStyle);
  const display = mountFormulaDisplay(document);
  const update = () => {
    const snapshot = form.getSnapshot();
    try { display.update(parseMacros(snapshot.value?.macrosJson || '{}'), snapshot.status === 'ready' && snapshot.value?.enabled !== false); }
    catch { display.update({}, false); }
  };
  const unsubscribe = form.subscribe(update);
  update();

  function Settings() {
    const snapshot = React.useSyncExternalStore(listener => form.subscribe(listener), () => form.getSnapshot());
    const baseId = React.useId();
    const initial = React.useMemo(() => loadRows(snapshot.value?.macrosJson || '{}'), []);
    const [rows, setRows] = React.useState(initial.rows);
    const [loadError, setLoadError] = React.useState(initial.error);
    const [parseSource, setParseSource] = React.useState('');
    const [parseMessage, setParseMessage] = React.useState(null);
    const [revision, setRevision] = React.useState(snapshot.revision);
    const [dirty, setDirty] = React.useState(false);
    const [message, setMessage] = React.useState({ text: '', tone: 'info' });
    const [busy, setBusy] = React.useState(false);
    const [toggleBusy, setToggleBusy] = React.useState(false);
    const [rowRevision, setRowRevision] = React.useState(0);
    const focusRowRef = React.useRef(null);
    const toggleDescriptionId = `${baseId}-toggle-description`;

    React.useEffect(() => {
      if (dirty) return;
      const loaded = loadRows(snapshot.value?.macrosJson || '{}');
      setRows(current => {
        if (current.length !== loaded.rows.length) return loaded.rows;
        return current.map((row, index) => {
          const next = loaded.rows[index];
          if (row.name === next.name && row.expansion === next.expansion) return row;
          return { ...row, name: next.name, expansion: next.expansion };
        });
      });
      setLoadError(loaded.error);
      setRevision(snapshot.revision);
    }, [snapshot, dirty]);

    React.useEffect(() => {
      if (focusRowRef.current === null) return;
      const id = focusRowRef.current;
      focusRowRef.current = null;
      const input = document.getElementById(`${baseId}-row-${id}-name`);
      // jsdom lacks attachEvent and warns when React's focus shim runs; real browsers
      // focus the field so keyboard users can type the macro immediately.
      if (input && typeof input.focus === 'function' && !/jsdom/i.test(navigator.userAgent)) {
        try { input.focus(); } catch { /* focus is a progressive enhancement */ }
      }
    }, [rowRevision]);

    const validation = React.useMemo(() => validateRows(rows), [rows]);
    const rowErrors = React.useMemo(() => {
      const map = new Map();
      for (const error of validation.errors) {
        const entry = map.get(error.index) || {};
        entry[error.field] = error.message;
        map.set(error.index, entry);
      }
      return map;
    }, [validation]);
    const locked = busy || toggleBusy || !snapshot.writable || snapshot.status !== 'ready';
    const enabled = snapshot.value?.enabled !== false;
    const supportedText = SUPPORTED_DEFINITIONS.map(item => item === '\\DeclareMathOperator' ? '\\DeclareMathOperator（含 * 形式）' : item).join('、');

    function editRow(id, field, value) {
      setRows(current => current.map(row => row.id === id ? { ...row, [field]: value } : row));
      setDirty(true);
      setLoadError('');
      setMessage({ text: '', tone: 'info' });
      setParseMessage(null);
    }

    function updateParseSource(value) {
      setParseSource(value);
      setParseMessage(null);
    }

    function addRow() {
      const row = makeRow();
      setRows(current => [...current, row]);
      setDirty(true);
      setLoadError('');
      setMessage({ text: '', tone: 'info' });
      focusRowRef.current = row.id;
      setRowRevision(value => value + 1);
    }

    function removeRow(id) {
      const index = rows.findIndex(row => row.id === id);
      const nextFocus = rows[index + 1]?.id ?? rows[index - 1]?.id ?? null;
      setRows(current => current.filter(row => row.id !== id));
      setDirty(true);
      setLoadError('');
      setMessage({ text: '', tone: 'info' });
      setParseMessage(null);
      if (nextFocus !== null) {
        focusRowRef.current = nextFocus;
        setRowRevision(value => value + 1);
      }
    }

    function importLatex() {
      if (!parseSource.trim()) {
        setParseMessage({ tone: 'error', text: '请先粘贴 LaTeX 宏定义。', errors: [], warnings: [] });
        return;
      }
      const result = parseLatexMacros(parseSource);
      const entries = Object.entries(result.macros);
      if (!entries.length) {
        setParseMessage({
          tone: result.errors.length ? 'error' : 'info',
          text: result.errors.length
            ? '没有导入任何宏，请修正下面的解析错误。'
            : `没有识别到宏定义。支持 ${supportedText}。`,
          errors: result.errors,
          warnings: result.warnings,
        });
        return;
      }
      const kept = rows.filter(row => row.name.trim() || row.expansion.trim());
      const positions = new Map();
      kept.forEach((row, index) => { positions.set(row.name.trim(), index); });
      const next = kept.map(row => ({ ...row }));
      let added = 0;
      let updated = 0;
      for (const [name, expansion] of entries) {
        const index = positions.get(name);
        if (index === undefined) {
          positions.set(name, next.length);
          next.push(makeRow(name, expansion));
          added += 1;
        } else {
          next[index] = { ...next[index], name, expansion };
          updated += 1;
        }
      }
      setRows(next);
      setDirty(true);
      setLoadError('');
      setMessage({ text: '', tone: 'info' });
      const remaining = validateRows(next).errors.length;
      setParseMessage({
        tone: result.errors.length || remaining ? 'warning' : 'success',
        text: `已导入 ${entries.length} 个宏（新增 ${added}，覆盖已有宏 ${updated}）${result.errors.length ? `，另有 ${result.errors.length} 处无法解析已跳过` : ''}${remaining ? `；列表还有 ${remaining} 处错误，请先修正` : ''}。请检查列表后点击“保存”。`,
        errors: result.errors,
        warnings: result.warnings,
      });
    }

    async function save() {
      const checked = validateRows(rows);
      if (checked.errors.length) {
        setMessage({ text: '请先修正列表中标出的错误。', tone: 'error' });
        return;
      }
      try {
        setBusy(true);
        setMessage({ text: '', tone: 'info' });
        const ok = await form.mutate([{ op: 'set', path: ['macrosJson'], value: checked.json }], revision);
        if (ok) {
          setDirty(false);
          setLoadError('');
          setParseMessage(null);
          setMessage({
            text: enabled ? '已保存，当前回答中的公式已更新。' : '已保存。宏渲染当前关闭，开启后生效。',
            tone: 'success',
          });
        } else {
          setMessage({ text: '保存未接受（配置可能已改变）。草稿只保留在当前设置页，关闭前请先复制。', tone: 'error' });
        }
      } catch (e) {
        setMessage({ text: String(e.message || e), tone: 'error' });
      } finally {
        setBusy(false);
      }
    }

    const e = React.createElement;
    const rowNodes = rows.map((row, index) => {
      const errors = rowErrors.get(index);
      const errorId = `${baseId}-row-${row.id}-error`;
      const nameInputId = `${baseId}-row-${row.id}-name`;
      const expansionInputId = `${baseId}-row-${row.id}-expansion`;
      return e('div', { className: 'lmx-kv-row', key: row.id },
        e('input', {
          id: nameInputId,
          className: 'lmx-input lmx-input-name',
          type: 'text',
          spellCheck: false,
          autoComplete: 'off',
          placeholder: '\\RR',
          'aria-label': `宏名 ${index + 1}`,
          'aria-invalid': errors?.name ? 'true' : undefined,
          'aria-describedby': errors ? errorId : undefined,
          disabled: locked,
          value: row.name,
          onChange: event => editRow(row.id, 'name', event.target.value),
        }),
        e('input', {
          id: expansionInputId,
          className: 'lmx-input lmx-input-expansion',
          type: 'text',
          spellCheck: false,
          autoComplete: 'off',
          placeholder: '\\mathbb{R}',
          'aria-label': `展开式 ${index + 1}`,
          'aria-invalid': errors?.expansion ? 'true' : undefined,
          'aria-describedby': errors ? errorId : undefined,
          disabled: locked,
          value: row.expansion,
          onChange: event => editRow(row.id, 'expansion', event.target.value),
        }),
        e('button', {
          type: 'button',
          className: 'lmx-icon-button',
          'aria-label': row.name.trim() ? `删除宏 ${row.name.trim()}` : `删除第 ${index + 1} 行`,
          title: '删除这一行',
          disabled: locked,
          onClick: () => removeRow(row.id),
        }, '×'),
        errors && e('p', { id: errorId, className: 'lmx-row-errors' }, Object.values(errors).join(' ')),
      );
    });

    return e('section', { className: 'lmx-page' },
      e('h2', { className: 'lmx-title' }, 'LaTeX 自定义宏'),
      e('p', { className: 'lmx-lead' }, '只改变助手公式的显示，不修改回答原文。用键值对逐条维护宏，或粘贴 LaTeX 宏定义自动解析。'),
      e('div', { className: 'lmx-card lmx-toggle-row' },
        e('div', null,
          e('div', { className: 'lmx-toggle-label' }, '启用宏渲染'),
          e('div', { id: toggleDescriptionId, className: 'lmx-hint' }, '关闭后保留宏配置，助手公式恢复 DSH 原显示。'),
        ),
        e('button', {
          type: 'button',
          role: 'switch',
          className: 'lmx-switch',
          'aria-checked': enabled,
          'aria-label': '启用宏渲染',
          'aria-describedby': toggleDescriptionId,
          disabled: locked,
          onClick: async () => {
            try {
              setToggleBusy(true);
              setMessage({ text: '', tone: 'info' });
              const next = !enabled;
              const commitsDraft = dirty && validation.errors.length === 0;
              const ok = await form.mutate([
                { op: 'set', path: ['enabled'], value: next },
                ...(commitsDraft ? [{ op: 'set', path: ['macrosJson'], value: validation.json }] : []),
              ], commitsDraft ? revision : undefined);
              if (ok) {
                if (commitsDraft) {
                  setDirty(false);
                  setLoadError('');
                  setParseMessage(null);
                }
                setRevision(form.getSnapshot().revision);
              } else {
                setMessage({ text: '开关保存失败（配置可能已改变）。', tone: 'error' });
              }
            } catch (error) {
              setMessage({ text: String(error.message || error), tone: 'error' });
            } finally {
              setToggleBusy(false);
            }
          },
        }, e('span', { className: 'lmx-switch-thumb' })),
      ),
      snapshot.status !== 'ready' && e('p', { className: 'lmx-status lmx-status-warning', role: 'status' }, '当前配置尚未加载或不可用，暂时无法编辑或保存。'),
      snapshot.status === 'ready' && !snapshot.writable && e('p', { className: 'lmx-status lmx-status-warning', role: 'status' }, '当前配置为只读，暂时无法编辑或保存。'),
      e('section', { className: 'lmx-group', 'aria-labelledby': `${baseId}-list-title` },
        e('div', { className: 'lmx-group-head' },
          e('h3', { id: `${baseId}-list-title`, className: 'lmx-group-title' }, '宏列表'),
          e('span', { className: 'lmx-count' }, `${validation.count} 个宏`),
        ),
        loadError && e('p', { className: 'lmx-status lmx-status-error', role: 'alert' }, loadError),
        e('div', { className: 'lmx-card' },
          rows.length > 0 && e('div', { className: 'lmx-kv-head' },
            e('span', { id: `${baseId}-name-heading` }, '宏名'),
            e('span', { id: `${baseId}-expansion-heading` }, '展开式'),
            e('span', { 'aria-hidden': 'true' }),
          ),
          rows.length === 0
            ? e('p', { className: 'lmx-empty' }, '还没有宏。点击“添加一行”手动输入，或在下方粘贴 LaTeX 宏定义后解析导入。')
            : rowNodes,
          e('div', { className: 'lmx-row-actions' },
            e('button', { type: 'button', className: 'lmx-button lmx-outline', disabled: locked, onClick: addRow }, '+ 添加一行'),
            e('span', { className: 'lmx-hint-inline' }, '宏名含反斜线，展开式中的参数写作 #1、#2。'),
          ),
        ),
      ),
      e('section', { className: 'lmx-group', 'aria-labelledby': `${baseId}-paste-title` },
        e('h3', { id: `${baseId}-paste-title`, className: 'lmx-group-title' }, '粘贴 LaTeX 定义'),
        e('div', { className: 'lmx-card lmx-card-padded' },
          e('p', { className: 'lmx-hint' }, `支持 ${supportedText}。解析出的宏会合并到上方列表，确认后点击“保存”。`),
          e('textarea', {
            className: 'lmx-textarea',
            'aria-label': '粘贴 LaTeX 宏定义',
            rows: 6,
            spellCheck: false,
            placeholder: '\\newcommand{\\RR}{\\mathbb{R}}\n\\newcommand{\\vect}[1]{\\mathbf{#1}}',
            disabled: locked,
            value: parseSource,
            onChange: event => updateParseSource(event.target.value),
          }),
          e('div', { className: 'lmx-inline-actions' },
            e('button', { type: 'button', className: 'lmx-button lmx-outline', disabled: locked, onClick: importLatex }, '解析并导入'),
            e('span', { className: 'lmx-hint-inline' }, '无法解析的定义会标明行列并跳过。'),
          ),
          parseMessage && e('div', {
            role: parseMessage.tone === 'error' ? 'alert' : 'status',
            className: `lmx-status${parseMessage.tone === 'error' ? ' lmx-status-error' : parseMessage.tone === 'warning' ? ' lmx-status-warning' : ''}`,
          },
            e('p', { className: 'lmx-status' }, parseMessage.text),
            parseMessage.errors?.length > 0 && e('ul', { className: 'lmx-issues' },
              parseMessage.errors.map((item, index) => e('li', { key: index }, `第 ${item.line} 行第 ${item.column} 列：${item.message}`)),
            ),
            parseMessage.warnings?.length > 0 && e('ul', { className: 'lmx-warnings' },
              parseMessage.warnings.map((item, index) => e('li', { key: index }, `第 ${item.line} 行第 ${item.column} 列：${item.message}`)),
            ),
          ),
        ),
      ),
      e('div', { className: 'lmx-footer' },
        e('button', { type: 'button', className: 'lmx-save', disabled: busy || toggleBusy || !dirty || validation.errors.length > 0 || !snapshot.writable || snapshot.status !== 'ready', onClick: save }, busy ? '保存中…' : '保存'),
        dirty && validation.errors.length === 0 && e('span', { className: 'lmx-dirty', 'aria-live': 'polite' }, '有未保存的修改'),
        validation.errors.length > 0 && e('span', { className: 'lmx-status lmx-status-error', role: 'alert' }, `列表中有 ${validation.errors.length} 处错误，请先修正。`),
        dirty && snapshot.revision !== revision && e('span', { className: 'lmx-dirty' }, '配置已在别处更新，保存时可能冲突。'),
        e('p', { role: 'status', className: `lmx-status${message.tone === 'error' ? ' lmx-status-error' : ''}` }, message.text),
      ),
      e('p', { className: 'lmx-hint' }, '暂不支持 LaTeX 宏包。无法安全重渲染时保留 DSH 原显示；流式回答沿用宿主完成后渲染的节奏。'),
    );
  }

  ctx.effect(() => ctx.slots.inject('settings.section', () => ctx.slots.register({ name: 'settings.section', id: 'latex-macros', order: 85, label: 'LaTeX 宏' }, Settings)));
  ctx.effect(() => () => { unsubscribe(); display.dispose(); style.remove(); uiStyle.remove(); });
}
