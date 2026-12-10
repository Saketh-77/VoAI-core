import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import test from 'node:test';

const script = new URL('../.github/release-version.js', import.meta.url).pathname;
const next = (latest, wanted) => execFileSync(process.execPath, [script, latest, wanted], { encoding: 'utf8', stdio: 'pipe' }).trim();

test('the release version is the next patch unless package.json is higher', () => {
  assert.equal(next('1.0.0', '1.0.0'), '1.0.1');
  assert.equal(next('1.0.9', '1.0.0'), '1.0.10');
  assert.equal(next('1.0.3', '1.1.0'), '1.1.0');
  assert.equal(next('1.9.0', '1.10.0'), '1.10.0');
  assert.equal(next('1.9.9', '2.0.0'), '2.0.0');
  assert.throws(() => next('', '1.0.0'));
});
