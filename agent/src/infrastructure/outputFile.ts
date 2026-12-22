import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const OUT = fileURLToPath(new URL('../../out/', import.meta.url));

/** Ghi vào agent/out/ (đã gitignore). */
export async function saveOutput(room: string, extension: 'md' | 'json', content: string): Promise<string> {
  await mkdir(OUT, { recursive: true });
  const safe = room.replace(/[^a-z0-9-]/gi, '_');
  const path = `${OUT}${new Date().toISOString().replace(/[:.]/g, '-')}-${safe}.${extension}`;
  await writeFile(path, content, 'utf8');
  return path;
}
