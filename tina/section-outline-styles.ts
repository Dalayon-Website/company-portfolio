// The visual editor is bundled separately from Astro's site styles.
export const outlineStyles = `
.dalayon-outline-page {
  display: grid;
  gap: 6px;
  margin-block-end: 12px;
  font-size: .875rem;
  font-weight: 600;
}

.dalayon-outline, .dalayon-page-settings {
  --outline-line: #d8dce5;
  --outline-text: #222638;
  --outline-muted: #545d71;
  --outline-accent: #244f8f;
  --outline-hover: #eef3fa;
  --outline-ease: 180ms ease;
  color: var(--outline-text);
  font-size: .875rem;
}

.dalayon-outline { border-block-start: 1px solid var(--outline-line); }
.dalayon-page-settings { padding-block: 3px 6px; }
.dalayon-page-settings-toggle { inline-size: 100%; }

.dalayon-outline button, .dalayon-page-settings-toggle {
  border-radius: 5px;
  transition: background-color 140ms ease, color 140ms ease, box-shadow 140ms ease;
}

.dalayon-outline button:focus-visible, .dalayon-page-settings-toggle:focus-visible {
  outline: 2px solid var(--outline-accent);
  outline-offset: -2px;
}

.dalayon-outline button:disabled { opacity: .5; }

.dalayon-outline-group + .dalayon-outline-group { border-block-start: 1px solid var(--outline-line); }

.dalayon-outline-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding-block: 6px;
}

.dalayon-outline-toggle {
  display: flex;
  align-items: center;
  gap: 6px;
  min-inline-size: 0;
  padding: 5px 6px;
  text-align: start;
}

.dalayon-outline-heading .dalayon-outline-toggle { flex: 1; flex-wrap: wrap; }
.dalayon-outline small { color: var(--outline-muted); font-size: .75rem; }
.dalayon-outline-chevron { flex: none; transition: transform var(--outline-ease); }
[aria-expanded="true"] > .dalayon-outline-chevron { transform: rotate(90deg); }

.dalayon-outline-select {
  flex: none;
  padding: 4px 7px;
  color: var(--outline-accent);
  font-size: .75rem;
}

.dalayon-outline-select[aria-current="true"] {
  background-color: #e6eefb;
  font-weight: 600;
}

.dalayon-outline-disclosure {
  display: grid;
  grid-template-rows: 0fr;
  opacity: 0;
  transition: grid-template-rows var(--outline-ease), opacity 140ms ease;
}

.dalayon-outline-disclosure[data-open="true"] { grid-template-rows: 1fr; opacity: 1; }
.dalayon-outline-disclosure > div { min-block-size: 0; overflow: hidden; }
.dalayon-outline-body { padding: 0 2px 10px; }
.dalayon-outline-empty { margin: 0 0 5px 6px; color: var(--outline-muted); font-size: .75rem; }
.dalayon-outline-list { display: grid; gap: 4px; margin: 0; padding: 0; list-style: none; }
.dalayon-outline-item { min-inline-size: 0; }

.dalayon-outline-row {
  display: flex;
  align-items: center;
  gap: 2px;
  min-inline-size: 0;
  padding: 2px 3px;
  border: 1px solid var(--outline-line);
  border-radius: 6px;
  background-color: #fff;
  transition: background-color 140ms ease, border-color 140ms ease;
}

.dalayon-outline-row[data-drop-target="true"] {
  border-color: var(--outline-accent);
  background-color: var(--outline-hover);
}

.dalayon-outline-grip { flex: none; padding-inline: 3px; color: var(--outline-muted); cursor: grab; user-select: none; }
.dalayon-outline-edit { flex: 1; min-inline-size: 0; padding: 5px 6px; text-align: start; line-height: 1.35; }
.dalayon-outline-edit > * { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dalayon-outline small.dalayon-outline-warning { color: #8a4a0f; }
.dalayon-outline-actions { flex: none; inline-size: 27px; block-size: 27px; color: var(--outline-muted); }
.dalayon-outline-visibility { display: grid; place-items: center; }
.dalayon-outline-row[data-hidden="true"] { background-color: #f1f3f6; }
.dalayon-outline-row[data-hidden="true"] .dalayon-outline-edit { color: var(--outline-muted); }

.dalayon-outline-nested {
  margin: 3px 0 3px 14px;
  padding-inline-start: 7px;
  border-inline-start: 1px solid var(--outline-line);
}

.dalayon-outline-nested .dalayon-outline-toggle { margin-block-end: 2px; font-size: .8125rem; }

.dalayon-outline-add {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-block-size: 26px;
  margin-block-start: 5px;
  padding: 2px 7px;
  border: 1px solid #b7c9e4;
  background-color: #fff;
  color: var(--outline-accent);
  font-size: .75rem;
  font-weight: 600;
}

.dalayon-outline-add > span { font-size: .95rem; line-height: 1; }

.dalayon-outline-row-menu, .dalayon-outline-section-menu {
  display: flex;
  flex-wrap: wrap;
  gap: 3px;
  padding: 4px;
  border: 1px solid var(--outline-line);
  border-radius: 6px;
  background: #fff;
}

.dalayon-outline-row-menu { justify-content: flex-end; margin-block: 3px; }
.dalayon-outline-section-menu { margin-block: 5px 2px; }
.dalayon-outline-row-menu button, .dalayon-outline-section-menu button { padding: 4px 6px; font-size: .75rem; text-align: start; }
.dalayon-outline-section-menu button { flex: 1 1 7.5rem; }
.dalayon-outline-remove { color: #9c3030; }
.dalayon-outline button:hover:not(:disabled), .dalayon-outline-add[aria-expanded="true"],
.dalayon-outline-actions[aria-expanded="true"], .dalayon-page-settings-toggle:hover { background-color: var(--outline-hover); }

@media (prefers-reduced-motion: reduce) {
  .dalayon-outline *, .dalayon-outline *::before, .dalayon-outline *::after, .dalayon-page-settings * { transition: none; }
}
`;
