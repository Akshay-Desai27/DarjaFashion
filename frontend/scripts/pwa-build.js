import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const publicShell = [
  'index.html',
  'offline.html',
  'logo.jpg',
  'manifest.webmanifest',
  'pwa/icon-192.png',
  'pwa/icon-512.png',
  'pwa/icon-maskable.png',
  'pwa/apple-touch-icon.png',
  'fonts/SpaceGrotesk.ttf',
  'fonts/NotoSansDevanagari.ttf',
  'home/illustrated/slide-1.webp',
  'home/adults-road-trip.webp',
];

export function pwaBuild() {
  return {
    name: 'darja-pwa',
    apply: 'build',
    async writeBundle({ dir }, bundle) {
      const compiledShell = new Set();
      function includeChunk(chunk) {
        if (!chunk || chunk.type !== 'chunk' || compiledShell.has(chunk.fileName)) return;
        compiledShell.add(chunk.fileName);
        for (const css of chunk.viteMetadata?.importedCss ?? []) compiledShell.add(css);
        for (const dependency of chunk.imports) includeChunk(bundle[dependency]);
      }
      for (const entry of Object.values(bundle)) {
        if (entry.type === 'chunk' && entry.isEntry) includeChunk(entry);
      }
      const shell = [...publicShell, ...compiledShell].sort();
      const worker = await readFile(new URL('../src/service-worker.js', import.meta.url), 'utf8');
      const hash = createHash('sha256').update(worker);
      for (const file of shell) hash.update(file).update(await readFile(join(dir, file)));
      const config = { version: hash.digest('hex').slice(0, 16), shell: shell.map(file => '/' + file) };
      await writeFile(join(dir, 'sw.js'), `const config = ${JSON.stringify(config)};\n${worker}`);
    },
  };
}
