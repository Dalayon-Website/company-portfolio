// The visual editor is bundled separately from Astro's site styles.
export const outlineStyles = `
.dalayon-outline-page {
  display: grid;
  gap: 6px;
  margin-block-end: 12px;
  font-size: .875rem;
  font-weight: 600;
}

.dalayon-outline, .dalayon-page-settings, .dalayon-settings-accordion, .dalayon-outline-section-menu {
  --outline-line: #d8dce5;
  --outline-text: #222638;
  --outline-muted: #545d71;
  --outline-accent: #244f8f;
  --outline-hover: #eef3fa;
  --outline-ease: 180ms ease;
  color: var(--outline-text);
  font-size: .875rem;
}

.dalayon-outline { display: grid; gap: 8px; }

.dalayon-page-settings, .dalayon-outline-group, .dalayon-settings-accordion {
  min-inline-size: 0;
  border: 1px solid var(--outline-line);
  border-radius: 6px;
  background-color: #fff;
}
.dalayon-page-settings, .dalayon-settings-accordion { margin-block-end: 8px; }
.dalayon-settings-accordion { inline-size: 100%; }

.dalayon-settings-accordion-toggle { inline-size: 100%; min-block-size: 36px; padding-inline: 10px; }
.dalayon-settings-accordion-fields { padding: 8px 10px 12px; border-block-start: 1px solid var(--outline-line); }
.dalayon-settings-accordion-fields > p { margin-block: 0 8px; white-space: normal; color: var(--outline-muted); }

.dalayon-padding-field {
  width: 100%;
  margin-block-end: 16px;
  padding-inline: 8px;
}

.dalayon-padding-range {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 4.25rem auto;
  align-items: center;
  gap: 8px;
  color: var(--outline-muted);
}
.dalayon-padding-range input[type="range"] { width: 100%; accent-color: var(--outline-accent); }

:where(div:has(> [data-section-settings-header]), .dalayon-section-settings-fields) {
  container: dalayon-section-settings / inline-size;
  --dalayon-setting-columns: minmax(0, 2fr) minmax(0, 3fr);
  --dalayon-setting-column-gap: 12px;
}

@container dalayon-section-settings (min-width: 19rem) {
  /* Tina's compact fields place their widget immediately after the label. */
  :where(div:has(> [data-section-settings-header]), .dalayon-section-settings-fields > div) > div:has(
    > label[for] + input:is([type="text"], [type="number"], [type="url"], [type="email"]),
    > label[for] + div > select,
    > label[for] + div > div > [role="switch"],
    > label[for] + div > button > .swatch-inner
  ), .dalayon-setting-row {
    display: grid;
    grid-template-columns: var(--dalayon-setting-columns);
    align-items: start;
    gap: 6px var(--dalayon-setting-column-gap);

    & > :first-child {
      grid-column: 1;
      margin-block: 0;
      padding-block-start: 8px;
      white-space: normal;
      overflow-wrap: anywhere;
    }

    & > :not(:first-child) { grid-column: 2; min-inline-size: 0; }
    & > div:has(> div > [role="switch"]) { justify-self: end; }
  }

  .dalayon-padding-field {
    display: grid;
    grid-template-columns: var(--dalayon-setting-columns);
    column-gap: var(--dalayon-setting-column-gap);
  }

  .dalayon-padding-range { grid-column: 2; }
}

.dalayon-outline button, .dalayon-outline-section-menu button, .dalayon-page-settings-toggle, .dalayon-settings-accordion-toggle {
  border-radius: 5px;
  transition: background-color 140ms ease, color 140ms ease, box-shadow 140ms ease;
}

.dalayon-outline button:focus-visible, .dalayon-outline-section-menu button:focus-visible,
.dalayon-page-settings-toggle:focus-visible, .dalayon-settings-accordion-toggle:focus-visible {
  outline: 2px solid var(--outline-accent);
  outline-offset: -2px;
}

.dalayon-outline button:disabled, .dalayon-outline-section-menu button:disabled { opacity: .5; }

.dalayon-outline-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 5px 6px;
}

.dalayon-outline-toggle {
  display: flex;
  align-items: center;
  gap: 6px;
  min-inline-size: 0;
  padding: 5px 6px;
  text-align: start;
}

.dalayon-page-settings-heading { display: flex; align-items: center; gap: 6px; padding-inline-end: 8px; }
.dalayon-page-settings-toggle { flex: 1; min-block-size: 42px; padding-inline: 10px 4px; }
.dalayon-page-settings-info {
  display: grid;
  place-items: center;
  flex: none;
  inline-size: 28px;
  block-size: 28px;
  border: 1px solid var(--outline-line);
  border-radius: 50%;
  color: var(--outline-accent);
  font-size: 0.8rem;
  font-weight: 700;
}
.dalayon-page-settings-info:hover, .dalayon-page-settings-info[aria-expanded="true"] { background: var(--outline-hover); }
.dalayon-page-settings-info:focus-visible { outline: 2px solid var(--outline-accent); outline-offset: 2px; }
.dalayon-page-settings-help { margin: 0; padding: 4px 12px 12px; color: var(--outline-muted); white-space: normal; }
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
.dalayon-outline-body {
  padding: 8px 10px 12px;
  border-block-start: 1px solid var(--outline-line);
}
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

:where(.dalayon-outline-nested) .dalayon-outline-row {
  border-color: #d2dce9;
  background-color: #edf2f8;
}

.dalayon-outline-row[data-selected="true"] {
  border-color: var(--outline-accent);
  background-color: #e4effe;
  box-shadow: inset 0 0 0 1px var(--outline-accent);
}

.dalayon-outline-row[data-drop-target="true"] {
  border-color: var(--outline-accent);
  background-color: var(--outline-hover);
}

.dalayon-outline-grip { flex: none; padding-inline: 3px; color: var(--outline-muted); cursor: grab; user-select: none; }
.dalayon-outline-edit { flex: 1; min-inline-size: 0; padding: 5px 6px; text-align: start; line-height: 1.35; }
.dalayon-outline-edit > * { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dalayon-outline-body > .dalayon-outline-list > li > .dalayon-outline-row .dalayon-outline-edit > span { font-weight: 600; }
.dalayon-outline small.dalayon-outline-warning { color: #8a4a0f; }
.dalayon-outline-actions { flex: none; inline-size: 27px; block-size: 27px; color: var(--outline-muted); }
.dalayon-outline-visibility { display: grid; place-items: center; }
.dalayon-outline-row[data-hidden="true"] { background-color: #f1f3f6; }
.dalayon-outline-row[data-hidden="true"] .dalayon-outline-edit { color: var(--outline-muted); }

.dalayon-outline-nested {
  margin: 3px 0 3px 14px;
  padding-inline-start: 6px;
  border-inline-start: 2px solid #bdcde1;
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

.dalayon-outline-row-menu,
.dalayon-outline-section-menu {
  position: fixed;
  inset: auto;
  display: none;
  visibility: hidden;
  box-sizing: border-box;
  inline-size: min(16rem, calc(100vw - 16px));
  margin: 0;
  padding: 5px;
  overflow-y: auto;
  overscroll-behavior: contain;
  border: 1px solid var(--outline-line);
  border-radius: 8px;
  background-color: #fff;
  color: var(--outline-text);
  box-shadow: 0 8px 28px rgb(30 41 59 / 18%), 0 2px 8px rgb(30 41 59 / 8%);
}

.dalayon-outline-row-menu { inline-size: min(9.5rem, calc(100vw - 16px)); }
.dalayon-outline-row-menu:popover-open, .dalayon-outline-section-menu:popover-open { display: grid; gap: 2px; }
.dalayon-outline-row-menu button, .dalayon-outline-section-menu button { min-block-size: 31px; padding: 4px 8px; text-align: start; }
.dalayon-outline-row-menu button { font-size: .8125rem; }
.dalayon-outline-remove { color: #9c3030; }
.dalayon-outline button:hover:not(:disabled), .dalayon-outline-section-menu button:hover:not(:disabled),
.dalayon-outline-add[aria-expanded="true"],
.dalayon-outline-actions[aria-expanded="true"], .dalayon-page-settings-toggle:hover,
.dalayon-settings-accordion-toggle:hover { background-color: var(--outline-hover); }

@media (prefers-reduced-motion: reduce) {
  .dalayon-outline *, .dalayon-outline *::before, .dalayon-outline *::after,
  .dalayon-page-settings *, .dalayon-settings-accordion *, .dalayon-outline-section-menu * { transition: none; }
}
`;
