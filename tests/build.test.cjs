'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const path = require('node:path'), fs = require('node:fs');
const { Script } = require('node:vm');
const base = path.resolve(__dirname, '..');
function build(t) {
  const tmp = fs.mkdtempSync(path.join(base, '.inline-test-'));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  const run = name => spawnSync(process.execPath, [path.join(base, 'tools/inline.cjs'), name], { cwd: tmp, encoding: 'utf8' });
  const read = name => fs.readFileSync(path.join(tmp, name), 'utf8');
  return { tmp, run, read };
}
test('a single HTML file includes the project license and all scripts parse', t => {
  const { run, read } = build(t);
  const built = run('夜 行.html');
  assert.equal(built.status, 0, built.stderr);
  const html = read('夜 行.html');
  assert.ok(html.includes(fs.readFileSync(path.join(base, 'LICENSE'), 'utf8')));
  assert.doesNotMatch(html, /(?:src|href)="(?:src\/|https?:)/);
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length, 6);
  for (const m of scripts) new Script(m[1]);
  assert.match(html, /<style>[\s\S]+<\/style>/);
});
test('portable build works from a different cwd and never replaces an existing file', t => {
  const { run, tmp, read } = build(t);
  fs.writeFileSync(path.join(tmp, 'keep.html'), 'mine');
  assert.notEqual(run('keep.html').status, 0);
  assert.equal(read('keep.html'), 'mine');
  assert.notEqual(run('no.txt').status, 0);
  assert.ok(!fs.existsSync(path.join(tmp, 'no.txt')));
});
test('two fresh builds are identical byte-for-byte', t => {
  const { run, read } = build(t);
  assert.equal(run('one.html').status, 0); assert.equal(run('two.html').status, 0);
  assert.equal(read('one.html'), read('two.html'));
});
