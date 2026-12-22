import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const OUT = fileURLToPath(new URL('../../out/', import.meta.url));

/** Ghi vào agent/out/ (đã gitignore). */
export async function saveSummary(room: string, markdown: string): Promise<string> {
  await mkdir(OUT, { recursive: true });
  const safe = room.replace(/[^a-z0-9-]/gi, '_');
  const path = `${OUT}${new Date().toISOString().replace(/[:.]/g, '-')}-${safe}.md`;
  await writeFile(path, markdown, 'utf8');
  return path;
}
