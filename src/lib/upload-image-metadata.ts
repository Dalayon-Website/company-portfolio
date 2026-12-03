import { readFile, realpath } from 'node:fs/promises';
import { isAbsolute, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { publicDir } from 'astro:config/server';
import { imageMetadata } from 'astro/assets/utils';

export async function uploadAspectRatio(image?: string) {
  if (!image?.startsWith('/uploads/')) return;
  try {
    const [uploads, file] = await Promise.all([
      realpath(fileURLToPath(new URL('uploads/', publicDir))),
      realpath(fileURLToPath(new URL(image.slice(1), publicDir))),
    ]);
    const path = relative(uploads, file);
    if (!path || path === '..' || path.startsWith('..' + sep) || isAbsolute(path)) return;

    const { width, height } = await imageMetadata(await readFile(file), image);
    if (width > 0 && height > 0) return width / height;
  } catch {
    // An unreadable upload has no intrinsic size to apply.
  }
}
