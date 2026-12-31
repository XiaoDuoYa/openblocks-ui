/**
 * Component-local CSS (rendered inside each mounted reply/toggle, so it leaves
 * with the plugin). Only Host theme tokens are used for host chrome.
 */
export const STYLES = `
.dsh-ob-root {
  display: flex;
  flex-direction: column;
  min-width: 0;
  font-size: var(--dsh-content-font-size, 14px);
  line-height: calc(24px + var(--dsh-content-font-delta, 0px));
  color: var(--dsw-alias-label-primary);
}
.dsh-ob-body {
  --dsh-ob-gap: 16px;
  display: flex;
  flex-direction: column;
  gap: var(--dsh-ob-gap);
  min-width: 0;
}
[data-chat-group-part="reasoning"] .dsh-ob-body { --dsh-ob-gap: 4px; }
.dsh-ob-body > [data-ob-part] { min-width: 0; }
.dsh-ob-reasoning { display: flex; flex-direction: column; }
.dsh-ob-reasoning:not([data-expanded]) {
  contain: size layout;
  height: calc(24px + var(--dsh-content-font-delta, 0px));
}
.dsh-ob-reasoning-row { overflow: hidden; }
.dsh-ob-reasoning-title { font-weight: 400; }
.dsh-ob-reasoning-sep {
  flex: none;
  width: 2px;
  height: 2px;
  margin: 0 8px;
  border-radius: 1px;
  background: var(--dsw-alias-label-caption, var(--dsw-alias-label-tertiary));
}
.dsh-ob-reasoning-summary {
  min-width: 0;
  overflow: hidden;
  flex: 1 1 auto;
  font-size: var(--dsh-content-font-size-secondary, 13px);
  line-height: calc(20px + var(--dsh-content-font-delta-secondary, 0px));
  white-space: nowrap;
}
.dsh-ob-reasoning-summary-text {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
}
.dsh-ob-reasoning-body {
  padding: 4px 0 4px calc(22px + var(--dsh-content-font-delta, 0px));
  min-width: 0;
}
.dsh-ob-stopped {
  align-self: flex-start;
  padding: 0 6px;
  border-radius: var(--dsw-radius-sm, 6px);
  background: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-layer-1)));
  color: var(--dsw-alias-label-tertiary);
  font-size: 11px;
  line-height: 18px;
}
.dsh-ob-incomplete {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
  padding: 9px 12px;
  border: 1px dashed var(--dsw-alias-border-l2, var(--dsw-alias-border-l1));
  border-radius: var(--dsw-radius-md, 8px);
  background: var(--dsw-alias-bg-layer-2, color-mix(in srgb, currentColor 4%, transparent));
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
}
.dsh-ob-incomplete-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  font-weight: 550;
}
.dsh-ob-incomplete-source {
  margin: 0;
  max-height: 160px;
  overflow: auto;
  color: var(--dsw-alias-label-tertiary);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 11px;
  line-height: 17px;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.dsh-ob-incomplete-source code { font: inherit; }
.dsh-ob-image {
  display: block;
  max-width: 100%;
  max-height: 420px;
  border-radius: var(--dsw-radius-md, 8px);
}
.dsh-ob-toggle {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  box-sizing: border-box;
  min-height: 28px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: var(--dsw-radius-sm, 6px);
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-tertiary);
  padding: 3px 10px;
  font: inherit;
  font-size: var(--dsh-content-font-size-secondary, 13px);
  line-height: calc(20px + var(--dsh-content-font-delta-secondary, 0px));
  white-space: nowrap;
  cursor: pointer;
}
.dsh-ob-toggle:hover:not(:disabled) {
  background: var(--dsw-alias-bg-layer-2, rgba(128, 128, 128, 0.12));
  color: var(--dsw-alias-label-secondary);
}
.dsh-ob-toggle[data-on="true"] { color: var(--dsw-alias-label-secondary); }
.dsh-ob-toggle:disabled { cursor: default; opacity: 0.55; }
.dsh-ob-toggle:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary);
  outline-offset: 2px;
}
.dsh-ob-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  flex: none;
  background: var(--dsw-alias-state-idle-primary);
}
.dsh-ob-toggle[data-on="true"] .dsh-ob-dot { background: var(--dsw-alias-state-success-primary); }
.dsh-ob-toggle[data-error="true"] .dsh-ob-dot { background: var(--dsw-alias-state-error-primary); }
.dsh-ob-toggle-state { color: var(--dsw-alias-label-tertiary); }
`
