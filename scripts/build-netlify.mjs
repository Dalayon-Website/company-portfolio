import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const clientId = process.env.NEXT_PUBLIC_TINA_CLIENT_ID?.trim();
const token = process.env.TINA_TOKEN?.trim();

if (Boolean(clientId) !== Boolean(token)) {
  console.error('Set both NEXT_PUBLIC_TINA_CLIENT_ID and TINA_TOKEN to build the hosted editor.');
  process.exit(1);
}

function run(entry, args, env = process.env) {
  const result = spawnSync(process.execPath, [entry, ...args], { env, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

if (clientId && token) {
  // TinaCloud validates the search settings as part of the shared schema.
  const searchToken = process.env.TINA_SEARCH_TOKEN?.trim();
  const tinaArgs = ['build', '--noTelemetry', '--no-client-build-cache'];
  if (!searchToken) tinaArgs.push('--skip-search-index');
  run('node_modules/@tinacms/cli/bin/tinacms', tinaArgs, {
    ...process.env,
    NEXT_PUBLIC_TINA_CLIENT_ID: clientId,
    TINA_TOKEN: token,
    TINA_SEARCH_TOKEN: searchToken,
  });

  // The CLI embeds the build token in the generated SDK. Use the function's environment at runtime.
  const clientPath = 'tina/__generated__/client.ts';
  const client = readFileSync(clientPath, 'utf8');
  const tokenLiteral = `token: ${JSON.stringify(token)}, queries`;
  const runtimeClient = client.replace(tokenLiteral, 'token: process.env.TINA_TOKEN, queries');
  if (client === runtimeClient || runtimeClient.includes(JSON.stringify(token))) {
    throw new Error('Could not replace the generated Tina SDK token with a runtime environment reference.');
  }
  writeFileSync(clientPath, runtimeClient);

  run('node_modules/astro/bin/astro.mjs', ['build', '--config', 'astro.editor.config.mjs'], {
    ...process.env,
    DALAYON_HOSTED_EDITOR: '1',
  });
} else {
  run('node_modules/astro/bin/astro.mjs', ['build']);
}
