// shared-core: what makes this a package any app can use.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import vm from 'node:vm';
import { ESLint } from 'eslint';
import { setup } from '../src/testing.js';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const modules = () => readdirSync(new URL('src', root)).filter((f) => f.endsWith('.js'));

test('Smaller modules: no module is over 600 lines', () => {
  for (const file of modules()) assert.ok(read(`src/${file}`).split('\n').length <= 600, file);
});

test('No browser APIs: a browser-only name in the core fails', async () => {
  const eslint = new ESLint({ cwd: root.pathname });
  const problems = (results) => results.flatMap((r) => r.messages.map((m) => `${r.filePath}:${m.line} ${m.message}`));
  assert.deepEqual(problems(await eslint.lintFiles('src')), []);
  for (const name of ['window.location', 'document.title', 'fetch("/api")', 'setTimeout(() => {}, 1)']) {
    const found = problems(await eslint.lintText(`export const x = () => ${name};`, { filePath: 'src/probe.js' }));
    assert.equal(found.length, 1, name);
  }
});

test('Every host function listed: the contract names all the core calls', () => {
  const doc = read('docs/host-ports.md');
  const used = new Set(modules().flatMap((f) => [...read(`src/${f}`).matchAll(/\bports\.(\w+)/g)].map((m) => m[1])));
  assert.ok(used.size > 10);
  for (const name of used) assert.ok(doc.includes(`| \`${name}\` |`), `docs/host-ports.md does not list ${name}`);
});

test('Stand-in host available: it drives the assistant with no camera or network', async () => {
  const host = setup();
  await host.assistant.hear({ text: 'when does this expire', sttLang: 'en-IN', probability: 1 });
  assert.match(host.text(), /February 2027/);
  assert.equal(host.view().tiles.name, 'Dolo 650');
});

// A bare engine: the language and Intl only. No window, fetch, timers or require.
function bare() {
  const lines = [];
  const context = vm.createContext({ console: { log: (line) => lines.push(line), error: (e) => lines.push(`ERROR ${e}`) } });
  vm.runInContext(read('dist/voai-core.js'), context);
  return { context, lines };
}

test('Reused by another client: the single file and the example speak the expiry', async () => {
  const { context, lines } = bare();
  await vm.runInContext(read('examples/standalone.js'), context);
  assert.match(lines.join('\n'), /SAY \[en\] .*February 2027/);
  assert.match(lines.join('\n'), /SHOW screen .*Dolo 650/);
});

test('Every language in one file: reply text and screen text for all, with nothing else loaded', async () => {
  const { context } = bare();
  const missing = await vm.runInContext(`(async () => {
    const out = [];
    for (const lang of Object.keys(VoAICore.LANGUAGES)) {
      await VoAICore.loadReplyText(lang);
      const text = VoAICore.render({ id: 'risk.question' }, lang);
      if (!VoAICore.strings[lang] || !text || (lang !== 'en' && text === VoAICore.render({ id: 'risk.question' }, 'en'))) out.push(lang);
    }
    return out.join();
  })()`, context);
  assert.equal(missing, '');
});
