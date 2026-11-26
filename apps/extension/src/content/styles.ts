export const OVERLAY_CSS = /* css */ `
:host {
  all: initial;
  position: fixed;
  inset: 0;
  z-index: 2147483647;
  pointer-events: none;
  --pf-accent: #ff5a36;
  --pf-bg: #16171a;
  --pf-surface: #1f2024;
  --pf-line: #2c2d33;
  --pf-text: #ececee;
  --pf-muted: #8d8e96;
  --pf-warn: #f5b84a;
  --pf-mono: ui-monospace, 'SF Mono', Menlo, monospace;
  font: 13px/1.45 system-ui, -apple-system, 'Segoe UI', sans-serif;
  color: var(--pf-text);
}
* { box-sizing: border-box; }

.highlight {
  position: fixed;
  border: 1.5px dashed var(--pf-accent);
  background: color-mix(in srgb, var(--pf-accent) 8%, transparent);
  border-radius: 2px;
  display: none;
}
.highlight.is-selected { border-style: solid; }
.highlight-label {
  position: absolute;
  top: -22px;
  left: -1.5px;
  padding: 2px 6px;
  background: var(--pf-accent);
  color: #fff;
  font: 11px/16px var(--pf-mono);
  border-radius: 3px 3px 3px 0;
  white-space: nowrap;
}

.toolbar {
  position: fixed;
  left: 50%;
  bottom: 20px;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 6px 6px 14px;
  background: var(--pf-bg);
  border: 1px solid var(--pf-line);
  border-radius: 999px;
  box-shadow: 0 8px 24px rgb(0 0 0 / 0.35);
  pointer-events: auto;
}
.toolbar-dot {
  width: 8px; height: 8px; border-radius: 50%;
  background: var(--pf-accent);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--pf-accent) 25%, transparent);
}
.toolbar-hint { color: var(--pf-muted); }
.toolbar-hint kbd {
  font: 11px var(--pf-mono);
  padding: 1px 5px;
  border: 1px solid var(--pf-line);
  border-radius: 4px;
  color: var(--pf-text);
}

button {
  font: inherit;
  color: var(--pf-text);
  background: var(--pf-surface);
  border: 1px solid var(--pf-line);
  border-radius: 999px;
  padding: 5px 12px;
  cursor: pointer;
}
button:hover { border-color: var(--pf-muted); }
button.primary { background: var(--pf-accent); border-color: var(--pf-accent); color: #fff; }

.panel {
  position: fixed;
  top: 16px;
  right: 16px;
  bottom: 16px;
  width: 360px;
  display: flex;
  flex-direction: column;
  background: var(--pf-bg);
  border: 1px solid var(--pf-line);
  border-radius: 12px;
  box-shadow: 0 16px 40px rgb(0 0 0 / 0.4);
  pointer-events: auto;
  overflow: hidden;
}
.panel[hidden] { display: none; }
.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 14px;
  border-bottom: 1px solid var(--pf-line);
}
.panel-title { font-weight: 600; }
.panel-title code { color: var(--pf-accent); }
.panel-body { overflow-y: auto; padding: 4px 14px 14px; }

section { padding-top: 14px; }
h3 {
  margin: 0 0 8px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--pf-muted);
}
code, .mono { font-family: var(--pf-mono); font-size: 12px; }
.selector { word-break: break-all; color: var(--pf-muted); }

.rule {
  padding: 10px;
  margin-bottom: 8px;
  background: var(--pf-surface);
  border: 1px solid var(--pf-line);
  border-radius: 8px;
}
.rule-head { display: flex; justify-content: space-between; gap: 8px; margin-bottom: 6px; }
.rule-source { color: var(--pf-muted); font-size: 11px; word-break: break-all; }
.rule-selector { color: var(--pf-accent); word-break: break-all; }
.badge {
  flex-shrink: 0;
  font-size: 11px;
  padding: 1px 7px;
  border-radius: 999px;
  border: 1px solid var(--pf-line);
  color: var(--pf-muted);
}
.badge.warn { border-color: var(--pf-warn); color: var(--pf-warn); }
.decl { display: flex; gap: 6px; }
.decl-prop { color: var(--pf-muted); }

.swatch {
  display: inline-block;
  width: 10px; height: 10px;
  margin-right: 6px;
  border-radius: 2px;
  border: 1px solid var(--pf-line);
  vertical-align: -1px;
}
.computed-row { display: flex; justify-content: space-between; gap: 12px; padding: 2px 0; }

textarea {
  width: 100%;
  min-height: 64px;
  resize: vertical;
  padding: 8px;
  font: 12px/1.5 var(--pf-mono);
  color: var(--pf-text);
  background: var(--pf-surface);
  border: 1px solid var(--pf-line);
  border-radius: 8px;
}
textarea:focus { outline: none; border-color: var(--pf-accent); }
.actions { display: flex; gap: 8px; margin-top: 8px; }
.error { margin-top: 6px; color: var(--pf-warn); font-size: 12px; }
.muted { color: var(--pf-muted); }
.pin-layer { position: fixed; inset: 0; pointer-events: none; }
.pin {
  position: fixed;
  width: 26px; height: 26px;
  padding: 0;
  display: flex; align-items: center; justify-content: center;
  border: 2px solid #fff;
  border-radius: 50% 50% 50% 3px;
  transform: rotate(-45deg);
  background: #b65a3c;
  box-shadow: 0 2px 6px rgb(0 0 0 / 0.28);
  pointer-events: auto;
  cursor: pointer;
}
.pin span { transform: rotate(45deg); color: #fff; font: 700 11px system-ui, sans-serif; }
.pin:hover { border-color: #fff; filter: brightness(1.08); }
.pin.is-active { box-shadow: 0 2px 8px rgb(0 0 0 / 0.3), 0 0 0 5px rgb(182 90 60 / 0.25); }
.pin[data-status='AI_WORKING'], .pin[data-status='PREVIEW_READY'] { background: #4f725d; }
.pin[data-status='PR_OPEN'], .pin[data-status='WAITING_DEPLOY'], .pin[data-status='APPROVED'] { background: #58728a; }
.pin[data-status='AI_WORKING'] { animation: pf-pulse 1.4s ease-in-out infinite; }
@keyframes pf-pulse { 50% { box-shadow: 0 2px 6px rgb(0 0 0 / 0.28), 0 0 0 6px rgb(79 114 93 / 0.25); } }
.pin[data-status='TASK_CREATED'] { background: #687078; }

.send-form { display: flex; flex-direction: column; }
.send-form button:disabled { opacity: 0.6; cursor: default; }
.messages { display: flex; flex-direction: column; gap: 10px; }
.message { padding: 10px; background: var(--pf-surface); border: 1px solid var(--pf-line); border-radius: 8px; }
.message.is-ai { border-color: #3d5a49; }
.message-head { display: flex; justify-content: space-between; gap: 8px; margin-bottom: 4px; font-size: 12px; }
.message p { margin: 0; white-space: pre-wrap; }
.status-row { margin-bottom: 10px; }
.status {
  display: inline-block;
  padding: 1px 8px;
  font-size: 11px; font-weight: 600;
  border-radius: 999px;
  color: #fff;
  background: #b65a3c;
}
.status[data-status='AI_WORKING'], .status[data-status='PREVIEW_READY'] { background: #4f725d; }
.status[data-status='PR_OPEN'], .status[data-status='WAITING_DEPLOY'], .status[data-status='APPROVED'] { background: #58728a; }
.status[data-status='TASK_CREATED'] { background: #687078; }
.thinking { display: flex; align-items: center; gap: 8px; padding: 10px; color: var(--pf-muted); }
.thinking-dot { width: 8px; height: 8px; border-radius: 50%; background: #4f725d; animation: pf-blink 1s ease-in-out infinite; }
@keyframes pf-blink { 50% { opacity: 0.25; } }
.proposal {
  margin-top: 12px;
  padding: 12px;
  border: 1px solid #3d5a49;
  border-radius: 8px;
  background: color-mix(in srgb, #4f725d 10%, var(--pf-surface));
}
.proposal-title { font-weight: 600; margin-bottom: 6px; }
.proposal-changes { margin-bottom: 10px; }
.proposal .actions { margin-top: 0; }
button.approve { background: #4f725d; border-color: #4f725d; color: #fff; }
.tech-details { margin-top: 18px; border-top: 1px solid var(--pf-line); }
.tech-details summary { padding-top: 12px; cursor: pointer; color: var(--pf-muted); font-size: 12px; }
`;
