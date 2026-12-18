export const OVERLAY_CSS = /* css */ `
:host {
  all: initial;
  position: fixed;
  inset: 0;
  z-index: 2147483647;
  pointer-events: none;
  /* Dashboard ile aynı renk dili: lacivert vurgu, toprak tonu açık yorumlar. */
  --pf-accent: #23415e;
  --pf-bg: #ffffff;
  --pf-surface: #fafaf8;
  --pf-line: #dde1e4;
  --pf-text: #1c2228;
  --pf-muted: #5b636b;
  --pf-warn: #96462c;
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
  color: #eef0f1;
  background: #262b30;
  border: 1px solid #3c434a;
  border-radius: 999px;
  box-shadow: 0 8px 24px rgb(0 0 0 / 0.3);
  pointer-events: auto;
}
.toolbar button { color: #eef0f1; background: #343a40; border-color: #4a5158; }
.toolbar-dot {
  width: 8px; height: 8px; border-radius: 50%;
  background: #b65a3c;
  box-shadow: 0 0 0 3px rgb(182 90 60 / 0.3);
}
.toolbar-hint { color: #a9b0b6; }
.toolbar-hint kbd {
  font: 11px var(--pf-mono);
  padding: 1px 5px;
  border: 1px solid #4a5158;
  border-radius: 4px;
  color: #eef0f1;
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

.bubble {
  position: fixed;
  width: 340px;
  max-height: min(560px, calc(100vh - 100px));
  display: flex;
  flex-direction: column;
  background: var(--pf-bg);
  border: 1px solid var(--pf-line);
  border-radius: 12px;
  box-shadow: 0 2px 4px rgb(28 34 40 / 0.06), 0 16px 40px rgb(28 34 40 / 0.18);
  pointer-events: auto;
}
.bubble[hidden] { display: none; }
.bubble.is-entering { animation: pf-pop 0.24s cubic-bezier(0.2, 0.9, 0.3, 1.15); }
@keyframes pf-pop {
  from { opacity: 0; transform: scale(0.9) translateY(4px); }
  to { opacity: 1; transform: none; }
}
@media (prefers-reduced-motion: reduce) {
  .bubble.is-entering { animation: pf-fade 0.12s ease-out; }
  @keyframes pf-fade { from { opacity: 0; } }
}

/* Pine doğru bakan küçük kuyruk */
.bubble-tail {
  position: absolute;
  width: 12px;
  height: 12px;
  margin-top: -6px;
  background: var(--pf-bg);
  border: 1px solid var(--pf-line);
  transform: rotate(45deg);
}
.bubble[data-side='right'] .bubble-tail { left: -7px; border-top: 0; border-right: 0; }
.bubble[data-side='left'] .bubble-tail { right: -7px; border-bottom: 0; border-left: 0; }

.bubble-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 10px 10px 14px;
  border-bottom: 1px solid var(--pf-line);
}
.bubble-title { display: flex; align-items: center; gap: 8px; font-weight: 600; }
.bubble-title code { color: var(--pf-muted); font-weight: 400; }
.bubble-number {
  width: 22px;
  height: 22px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: #b65a3c;
  color: #fff;
  font-size: 11px;
  font-weight: 700;
}
.bubble-number[data-status='AI_WORKING'], .bubble-number[data-status='PREVIEW_READY'] { background: #4f725d; }
.bubble-number[data-status='PR_OPEN'], .bubble-number[data-status='WAITING_DEPLOY'], .bubble-number[data-status='APPROVED'] { background: #58728a; }
.bubble-number[data-status='TASK_CREATED'] { background: #687078; }
.bubble-body { min-height: 0; overflow-y: auto; padding: 0 14px 14px; border-radius: 0 0 12px 12px; }

.icon-button {
  width: 28px;
  height: 28px;
  display: grid;
  place-items: center;
  padding: 0;
  color: var(--pf-muted);
  background: transparent;
  border: 0;
  border-radius: 8px;
}
.icon-button:hover { color: var(--pf-text); background: var(--pf-surface); }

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
  font: 13px/1.5 system-ui, -apple-system, sans-serif;
  color: var(--pf-text);
  background: var(--pf-bg);
  border: 1px solid var(--pf-line);
  border-radius: 8px;
}
textarea:focus { outline: none; border-color: var(--pf-accent); box-shadow: 0 0 0 3px rgb(35 65 94 / 0.12); }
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
.send-form textarea { min-height: 0; }
.send-form.is-sending textarea { opacity: 0.6; }
.send-hint { margin-top: 6px; font-size: 11px; color: var(--pf-muted); }
.send-hint kbd {
  padding: 0 4px;
  border: 1px solid var(--pf-line);
  border-radius: 4px;
  background: var(--pf-surface);
  font: 10px var(--pf-mono);
}
.messages { display: flex; flex-direction: column; gap: 10px; }
.message { padding: 10px; background: var(--pf-surface); border: 1px solid var(--pf-line); border-radius: 8px; }
.message.is-ai { border-color: #c9d6cd; background: #f3f7f4; }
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
  border: 1px solid #b9cbbf;
  border-radius: 8px;
  background: #f0f5f1;
}
.proposal-title { font-weight: 600; margin-bottom: 6px; }
.proposal-changes { margin-bottom: 10px; }
.text-change { display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px; margin-bottom: 10px; font-size: 13px; }
.text-from { color: var(--pf-muted); text-decoration: line-through; }
.text-arrow { color: var(--pf-muted); }
.text-to { font-weight: 600; }
.proposal .actions { margin-top: 0; }
button.approve { background: #4f725d; border-color: #4f725d; color: #fff; }
.tech-details { margin-top: 18px; border-top: 1px solid var(--pf-line); }
.tech-details summary { padding-top: 12px; cursor: pointer; color: var(--pf-muted); font-size: 12px; }
`;
