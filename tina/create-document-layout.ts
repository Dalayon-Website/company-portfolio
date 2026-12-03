const scope = '#root[data-dalayon-create-document]';
const form = '[data-test^="form:src/content/"]';
const shell = `${scope} div:has(> div > ${form})`;
const card = `${scope} ${form} > .py-5.px-4`;
const fields = `${card} > div`;

const styles = `
${shell} {
  --dalayon-create-width: 720px;
  --dalayon-create-gutter: clamp(12px, 3vw, 24px);
}

${shell} > div:has(> div > nav) {
  padding: 10px var(--dalayon-create-gutter);
}

${shell} > div > div:has(> nav) {
  max-inline-size: var(--dalayon-create-width);
}

${shell} > div:has(> ${form}) {
  display: flex;
  flex: 0 1 auto;
  flex-direction: column;
  min-block-size: 0;
}

${scope} ${form} {
  block-size: auto;
  min-block-size: 0;
}

${card} {
  max-inline-size: var(--dalayon-create-width);
  inline-size: calc(100% - 2 * var(--dalayon-create-gutter));
  margin: 16px auto;
  padding: clamp(14px, 2.5vw, 24px);
  border: 1px solid #d8dce5;
  border-radius: 10px;
  background: #fff;
}

${fields} {
  display: grid;
  gap: 14px;
  block-size: auto;
  white-space: normal;
}

${fields} > * {
  min-inline-size: 0;
  margin-block: 0;
  padding-inline: 0;
}

${fields} > :has(input:is([name="hideTitle"], [name="showInNavigation"], [name="featured"])) {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 12px;
}

${fields} > :has(input:is([name="hideTitle"], [name="showInNavigation"], [name="featured"])) > label {
  margin-block-end: 0;
}

${fields} > div > label > span.italic { color: #545d71; }
${fields} input:is([name="title"], [name="filename"]) { padding-block: 5px; }
${fields} > div > .pt-1.mb-5:has(> button) { margin-block-end: 0; padding-block-start: 0; }
${fields} > div > .pt-1.mb-5 > button { padding-block: 7px; }

@media (min-width: 640px) {
  ${fields} > fieldset:has(input[name="draft"]) > .grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

${shell} > .h-16:has(> .max-w-form) {
  justify-content: center;
  block-size: 48px;
  padding-inline: var(--dalayon-create-gutter);
  border: 0;
  background: transparent;
}

${shell} > .h-16 > .max-w-form {
  max-inline-size: var(--dalayon-create-width);
}

${shell} > .h-16 > .max-w-form > button {
  block-size: 36px;
  padding-inline: 16px;
}
`;

export function installCreateDocumentStyles() {
  if (document.head.querySelector('[data-dalayon-create-document-styles]')) return;
  const style = document.createElement('style');
  style.dataset.dalayonCreateDocumentStyles = '';
  style.textContent = styles;
  document.head.append(style);
}
