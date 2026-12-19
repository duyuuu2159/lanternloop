'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const { solve } = require('../tools/solver.cjs');
const L = require('../src/engine.js');
const { levels, chapters } = require('../src/levels.js');

test('independent solver rejects bad input and invalid caps', () => {
  assert.throws(() => solve('0/..'), TypeError);
  assert.throws(() => solve('a'), TypeError);
  assert.throws(() => solve('..', 5), TypeError);
  assert.throws(() => solve('.', 0), RangeError);
});
test('no path can satisfy four adjacent zeros', () => {
  assert.deepEqual(solve('00/00').solutions, []);
});
test('all unconstrained one-cell and two-cell cycles are enumerated', () => {
  assert.deepEqual(solve('.').solutions, ['#']);
  assert.equal(solve('../..', 99).solutions.length, 13);
  assert.equal(solve('../..', 2).solutions.length, 2);
});
test('edge judge and dual solver agree on the entire blank 3×3 state space', () => {
  const g = L.graph('.../.../...'), legal = [];
  for (let i = 0; i < 512; i++) {
    const shape = i.toString(2).padStart(9, '0').replaceAll('0', '.').replaceAll('1', '#').match(/.../g).join('/');
    if (L.inspect(g, L.outline(g, shape)).solved) legal.push(shape);
  }
  assert.equal(legal.length, 213);
  assert.deepEqual(solve(g.spec, 512).solutions.sort(), legal.sort());
});
test('every 2×2 puzzle with any subset of 0–3 clues agrees with brute-force edge enumeration', () => {
  const blank = L.graph('../..'), counts = [];
  for (let k = 0; k < 4096; k++) {
    const b = blank.edges.map(e => k >> e.id & 1), judge = L.inspect(blank, b);
    if (judge.solved) counts.push(judge.cells.map(c => String(c.paths)));
  }
  assert.equal(counts.length, 13);
  for (let i = 0; i < 625; i++) {
    const clues = i.toString(5).padStart(4, '0').replaceAll('4', '.');
    const spec = clues.slice(0, 2) + '/' + clues.slice(2);
    const n = counts.filter(row => row.every((s, j) => clues[j] === '.' || clues[j] === s)).length;
    assert.equal(solve(spec, 20).solutions.length, n, spec);
  }
});
test('the collection has four six-village chapters and distinct bilingual verses', () => {
  assert.equal(chapters.length, 4); assert.equal(levels.length, 24);
  for (const lang of [0, 1]) for (const field of ['name', 'verse']) {
    assert.equal(new Set(levels.map(l => l[field][lang])).size, levels.length);
  }
  assert.equal(new Set(levels.map(l => l.spec)).size, levels.length);
});
test('tutorial is editable and gradually withdraws the starter edges', () => {
  const starts = levels.map(l => L.initial(L.graph(l.spec), l).filter(Boolean).length);
  assert.ok(starts[0] > starts[1] && starts[1] > 0);
  assert.ok(starts.slice(2).every(n => n === 0));
});
for (const [i, level] of levels.entries()) {
  test(`${i + 1} · ${level.name[0]}: unique from clues alone, and reachable by hint steps`, () => {
    const g = L.graph(level.spec);
    assert.equal(g.n, 4 + Math.floor(i / 6));
    const { solutions } = solve(level.spec, 2);
    assert.deepEqual(solutions, [level.shape]);
    const answer = L.outline(g, solutions[0]), start = L.initial(g, level);
    assert.equal(L.inspect(g, answer).solved, true);
    assert.equal(L.inspect(g, start).solved, false);
    assert.ok(start.every((value, id) => value === L.EMPTY || value === answer[id]));
    const b = start.slice();
    let steps = 0;
    while (!L.inspect(g, b).solved) {
      assert.ok(steps++ < b.length, 'hints did not converge');
      const before = b.slice(), move = L.hint(g, b, answer);
      assert.deepEqual(b, before, 'a preview must not edit the board');
      assert.equal(b[move.id], L.EMPTY);
      assert.equal(move.value, answer[move.id] || L.CROSS);
      b[move.id] = move.value;
      assert.equal(L.inspect(g, b).problem, null);
    }
    assert.deepEqual(b.map(v => v === L.CROSS ? 0 : v), answer);
  });
}
