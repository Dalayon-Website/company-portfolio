import { isAbsolute, relative, resolve, sep } from 'node:path';
import { isRunnableDevEnvironment } from 'vite';

function isContentFile(root, file) {
  const path = relative(resolve(root, 'src/content'), file);
  return path && !isAbsolute(path) && path !== '..' && !path.startsWith('..' + sep);
}

/** @returns {import('vite').Plugin} */
export function editorContentUpdates() {
  return {
    name: 'dalayon-editor-content-updates',
    apply: 'serve',
    configureServer(server) {
      const { client, ssr } = server.environments;
      if (!client?.hot || !ssr?.hot) return;

      let contentInvalidated = false;
      const sendSsr = ssr.hot.send.bind(ssr.hot);
      ssr.hot.send = (message, data) => {
        if (message === 'astro:content-changed') {
          contentInvalidated = true;
          queueMicrotask(() => { contentInvalidated = false; });
        }
        if (typeof message === 'string') sendSsr(message, data);
        else sendSsr(message);
      };

      const sendClient = client.hot.send.bind(client.hot);
      client.hot.send = (message, data) => {
        if (typeof message === 'string') {
          sendClient(message, data);
          return;
        }
        // The Astro content store signals SSR invalidation immediately before its wildcard reload.
        if (contentInvalidated && message.type === 'full-reload' && message.path === '*' && !message.triggeredBy) {
          sendClient('dalayon:content-updated', {});
          return;
        }
        sendClient(message);
      };
    },
    hotUpdate: {
      order: 'pre',
      handler({ file, modules, server, timestamp }) {
        const environment = this.environment;
        if (!modules.length || !isContentFile(server.config.root, file) || !isRunnableDevEnvironment(environment)) return;

        // Imported content such as the header and footer is outside Astro's content collections.
        const invalidatedModules = new Set();
        for (const module of modules) environment.moduleGraph.invalidateModule(module, invalidatedModules, timestamp, true);
        for (const { id } of invalidatedModules) {
          const evaluated = id && environment.runner.evaluatedModules.getModuleById(id);
          if (evaluated) environment.runner.evaluatedModules.invalidateModule(evaluated);
        }
        // These forms are already rendered by the live edit. Shared site settings can also affect other previews.
        const refreshPreview = relative(resolve(server.config.root, 'src/content/settings'), file) === 'site.json';
        server.environments.client.hot.send('dalayon:content-updated', { refreshPreview });
        return [];
      },
    },
  };
}
