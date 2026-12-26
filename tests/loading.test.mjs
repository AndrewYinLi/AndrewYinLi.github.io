import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

test('every game module and stylesheet uses the same deployment version', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const script = html.match(/<head>.*?<script>(.*?)<\/script>/s)[1];
  const elements = [];
  const document = {
    lastModified: '12/26/2026 12:34:56',
    createElement: () => ({ setAttribute() {} }),
    head: { append: element => elements.push(element) }
  };
  runInNewContext(script, { document, location: { search: '' }, URLSearchParams });
  const { imports } = JSON.parse(elements.find(el => el.type === 'importmap').textContent);
  const links = elements.map(el => el.href);
  const folder = new URL('../assets/igloo/', import.meta.url);
  for (const file of readdirSync(folder, { recursive: true })) {
    if (file.startsWith('vendor/')) continue;
    const path = './assets/igloo/' + file;
    const versioned = path + '?v=' + Date.parse(document.lastModified);
    if (file.endsWith('.js')) assert.equal(imports[path], versioned, file);
    if (file.endsWith('.css') || file === 'main.js') assert.ok(links.includes(versioned), file);
  }
});
