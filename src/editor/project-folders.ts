import type { APIRoute } from 'astro';
import { lstat, mkdir, mkdtemp, readdir, realpath, rename, rm, rmdir } from 'node:fs/promises';
import { join, resolve, sep } from 'node:path';
import client from '../../tina/__generated__/client';
import { articleDirectories, contentPath, projectFolderSlug, type ProjectFolderUrl } from '../lib/editor-pages';
import { getProjects, projectPath } from '../lib/projects';

export const prerender = false;

class FolderError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}

function validName(name: unknown): name is string {
  return typeof name === 'string' && name.length <= 255 && /^[a-z\d_.-]+$/i.test(name) &&
    !name.endsWith('.') && !/^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(name);
}

async function folderState(path: string) {
  try {
    return await lstat(path);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
  }
}

async function projectFolder(parts: string[]) {
  const workspace = await realpath(process.cwd());
  let path = workspace;
  for (const part of [...articleDirectories.project.split('/').filter(Boolean), ...parts]) {
    path = join(path, part);
    const state = await folderState(path);
    if (!state) throw new FolderError('This folder no longer exists.', 404);
    if (!state.isDirectory() || state.isSymbolicLink()) throw new FolderError('Choose a Case Studies folder.', 400);
  }
  return { workspace, path };
}

async function folderFiles(path: string, prefix = ''): Promise<string[]> {
  const files: string[] = [];
  for (const entry of await readdir(path, { withFileTypes: true })) {
    const name = prefix + entry.name;
    if (entry.isDirectory()) files.push(...await folderFiles(join(path, entry.name), name + '/'));
    else files.push(name);
  }
  return files;
}

function visibleFileCount(files: string[]) {
  return files.filter((name) => !name.endsWith('/.gitkeep.md') && name !== '.gitkeep.md').length;
}

async function removeOldIndexEntries(path: string, relativePath: string, files: string[]) {
  const api = new URL(client.apiUrl);
  if (!['localhost', '127.0.0.1', '[::1]'].includes(api.hostname) || await folderState(path)) return;
  // Tina's filesystem watcher can leave cached records behind. Clear them using its document mutation.
  for (const file of files.filter((name) => name.endsWith('.md'))) {
    if (await folderState(join(path, file))) continue;
    try {
      await client.request({
        query: `mutation RemoveOldFolderFile($path: String!) {
          deleteDocument(collection: "project", relativePath: $path) { __typename }
        }`,
        variables: { path: relativePath + '/' + file },
      }, {});
    } catch (error) {
      // A watcher may already have removed this record.
      if (!(error instanceof Error) || !error.message.includes('does not exist')) {
        console.warn('Could not refresh the local TinaCMS folder index.', error);
      }
    }
  }
}

async function moveFolder(source: string, destination: string) {
  try {
    await rename(source, destination);
    return;
  } catch (error) {
    if (process.platform !== 'win32' || !['EPERM', 'EBUSY', 'EACCES'].includes((error as NodeJS.ErrnoException).code ?? '')) throw error;
  }

  // A Windows watcher can hold a directory open while still allowing its files to move.
  const folders: { from: string; to: string }[] = [];
  const files: { from: string; to: string }[] = [];
  const removed: string[] = [];
  async function moveContents(from: string, to: string) {
    await mkdir(to);
    folders.push({ from, to });
    for (const entry of await readdir(from, { withFileTypes: true })) {
      const original = join(from, entry.name);
      const next = join(to, entry.name);
      if (entry.isDirectory()) await moveContents(original, next);
      else {
        await rename(original, next);
        files.push({ from: original, to: next });
      }
    }
  }

  try {
    await moveContents(source, destination);
    for (const { from } of folders.toReversed()) {
      await rmdir(from);
      removed.push(from);
    }
  } catch (error) {
    try {
      for (const path of removed.reverse()) await mkdir(path, { recursive: true });
      for (const { from, to } of files.reverse()) {
        if (await folderState(from)) throw new Error('A file was written at the original path during the move.');
        await rename(to, from);
      }
      for (const { to } of folders.reverse()) await rmdir(to);
    } catch (restoreError) {
      throw new AggregateError([error, restoreError], 'The folder move could not be fully reversed.');
    }
    throw error;
  }
}

async function stageFolder(workspace: string, path: string) {
  const staging = join(workspace, '.tina-local');
  if (await realpath(staging) !== staging) throw new FolderError('The local TinaCMS directory is unavailable.', 500);
  const batch = await mkdtemp(join(staging, 'folder-move-'));
  if (!batch.startsWith(staging + sep)) throw new FolderError('The local TinaCMS directory is unavailable.', 500);
  const folder = join(batch, 'folder');
  try {
    await moveFolder(path, folder);
  } catch (error) {
    await rmdir(batch).catch(() => {});
    throw error;
  }
  return { batch, folder };
}

async function handleFolder(body: Record<string, unknown>) {
  const { action, path: relativePath, name, expectedFiles } = body;
  const parts = typeof relativePath === 'string' ? relativePath.split('/') : [];
  const listRoot = action === 'list' && relativePath === '';
  if (!listRoot && (!parts.length || !parts.every(validName))) throw new FolderError('Choose a Case Studies folder.', 400);
  const { workspace, path } = await projectFolder(listRoot ? [] : parts);

  if (action === 'list') {
    const entries = await readdir(path, { withFileTypes: true });
    return { folders: entries.filter((entry) => entry.isDirectory()).map(({ name }) => name) };
  }
  if (action === 'inspect') {
    const files = visibleFileCount(await folderFiles(path));
    if (body.includeUrls !== true) return { files };
    const folder = parts.join('/') + '/';
    const folderSlug = projectFolderSlug(folder);
    const urls = (await getProjects(true)).flatMap((project): ProjectFolderUrl[] => {
      if (!project.filePath || !contentPath(project.filePath)?.startsWith(articleDirectories.project + folder) ||
        !(project.id.startsWith(folderSlug) || project.id + '/' === folderSlug)) return [];
      return [{ path: projectPath(project), published: !project.data.draft }];
    });
    return { files, urls };
  }
  if (action === 'rename') {
    if (!validName(name)) throw new FolderError('Enter a folder name using letters, numbers, periods, dashes, or underscores.', 400);
    if (parts.at(-1) === name) throw new FolderError('Enter a different folder name.', 400);
    const parents = parts.slice(0, -1);
    const destination = resolve(path, '..', name);
    const existing = await folderState(destination);
    if (existing && (existing.isSymbolicLink() || await realpath(destination) !== await realpath(path))) {
      throw new FolderError('That folder name is already in use.', 409);
    }
    const files = await folderFiles(path);
    if (existing) {
      // Case-only changes can resolve to the original directory on Windows.
      const { batch, folder } = await stageFolder(workspace, path);
      try {
        await moveFolder(folder, destination);
      } catch (error) {
        await moveFolder(folder, path);
        throw error;
      } finally {
        await rmdir(batch).catch(() => {});
      }
    } else {
      await moveFolder(path, destination);
    }
    await removeOldIndexEntries(path, parts.join('/'), files);
    return { path: [...parents, name].join('/') };
  }

  if (action === 'delete') {
    const files = await folderFiles(path);
    if (visibleFileCount(files) !== expectedFiles) throw new FolderError('The folder contents changed. Reopen Delete folder to review them.', 409);

    // Move the folder out of the content tree together, even if cleaning up the staged files takes longer.
    const { batch } = await stageFolder(workspace, path);
    await rm(batch, { recursive: true, maxRetries: 2 }).catch((error) => {
      console.warn('Could not clean up the removed Case Studies folder.', error);
    });
    await removeOldIndexEntries(path, parts.join('/'), files);
    return { deleted: true };
  }

  throw new FolderError('Choose a folder action.', 400);
}

let pending = Promise.resolve();

export const POST: APIRoute = async ({ request, url }) => {
  if (!import.meta.env.DEV) return new Response(null, { status: 404 });
  if (request.headers.get('origin') !== url.origin || request.headers.get('sec-fetch-site') === 'cross-site') {
    return Response.json({ error: 'Open this action from the TinaCMS editor.' }, { status: 403 });
  }
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') {
    return Response.json({ error: 'Choose a folder action.' }, { status: 415 });
  }
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return Response.json({ error: 'Choose a folder action.' }, { status: 400 });
  }
  const result = pending.then(() => handleFolder(body));
  pending = result.then(() => {}, () => {});
  try {
    return Response.json(await result);
  } catch (error) {
    if (error instanceof FolderError) return Response.json({ error: error.message }, { status: error.status });
    console.error('Case Studies folder action failed.', error);
    return Response.json({ error: 'Could not update the folder. Check that it is available and try again.' }, { status: 500 });
  }
};
