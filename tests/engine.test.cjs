'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const L = require('../src/engine.js');
const { restore, progressStamp, readProgressStamp, previewProgress, stroke } = require('../src/player.js');
const { levels } = require('../src/levels.js');
const { EMPTY, PATH, CROSS } = L;
const small = L.graph('../..'), meadow = L.graph('.../.../...');
const blank = g => g.edges.map(() => EMPTY);
const play = (g, paths, marks = []) => g.edges.map(e => paths.includes(e.id) ? PATH : marks.includes(e.id) ? CROSS : EMPTY);

test('graph allocates every edge once and joins each endpoint', () => {
  assert.equal(meadow.edges.length, 24);
  assert.equal(meadow.dots.length, 16);
  for (const e of meadow.edges) {
    assert.equal(meadow[e.vertical ? 'v' : 'h'](e.r, e.c), e.id);
    assert.ok(meadow.dots[e.a].includes(e.id));
    assert.ok(meadow.dots[e.b].includes(e.id));
  }
  assert.equal(meadow.dots.flat().length, meadow.edges.length * 2);
});
test('interior neighbors agree about their shared path', () => {
  const e = small.v(0, 1);
  assert.deepEqual(small.edges[e].cells, [0, 1]);
  assert.equal(small.cells[0].around[1], small.cells[1].around[3]);
  assert.deepEqual(small.edges[0].cells, [0]);
});
test('zero is not an empty clue', () => {
  const g = L.graph('0./..'), s = L.inspect(g, blank(g));
  assert.equal(g.total, 1); assert.equal(s.lit, 1); assert.equal(s.solved, false);
  assert.equal(s.cells[1].matched, false);
});
test('rejects malformed maps and overlarge squares', () => {
  for (const x of [null, '', ['.'], '1/..', '4', 'x', '1./../', Array(13).fill('.'.repeat(13)).join('/')]) {
    assert.throws(() => L.graph(x), TypeError);
  }
  assert.throws(() => L.outline(small, '#'), TypeError);
  assert.throws(() => L.outline(small, '1./.#'), TypeError);
});
test('invalid edge states do not reach the judge', () => {
  for (const b of [[], [1], small.edges.map(() => '0'), new Array(12), new Uint8Array(12)]) {
    assert.throws(() => L.inspect(small, b), TypeError);
  }
});
test('outlining a filled pair cancels the internal edge', () => {
  const b = L.outline(small, '##/..');
  assert.equal(b[small.v(0, 1)], EMPTY);
  assert.equal(b.filter(Boolean).length, 6);
  assert.equal(L.inspect(small, b).solved, true);
});
test('all clues alone do not imply a win', () => {
  const g = L.graph('1./..'), s = L.inspect(g, play(g, [0]));
  assert.equal(s.lit, g.total); assert.equal(s.solved, false); assert.equal(s.problem, null);
});
test('a simple nonempty cycle with correct counts wins', () => {
  const g = L.graph('22/22');
  const s = L.inspect(g, L.outline(g, '##/##'));
  assert.ok(s.solved); assert.equal(s.lit, 4); assert.equal(s.components, 1);
});
test('crosses outside the route do not change a win', () => {
  const g = L.graph('22/22');
  const b = L.outline(g, '##/##');
  assert.ok(L.inspect(g, b.map(v => v || CROSS)).solved);
});
test('a branch is an invalid junction even if it touches a cycle', () => {
  const b = L.outline(small, '#./..');
  b[small.h(0, 1)] = PATH;
  const s = L.inspect(small, b);
  assert.equal(s.problem, 'branch'); assert.deepEqual(s.badDots, [1]); assert.equal(s.solved, false);
});
test('touching loops have degree four at the contact point', () => {
  const s = L.inspect(small, L.outline(small, '#./.#'));
  assert.equal(s.degree[4], 4); assert.equal(s.solved, false); assert.equal(s.problem, 'branch');
});
test('two separate closed components cannot win', () => {
  const s = L.inspect(meadow, L.outline(meadow, '#../.../..#'));
  assert.equal(s.components, 2); assert.equal(s.cycles, 2); assert.equal(s.problem, 'early'); assert.ok(!s.solved);
});
test('a closed component with a detached partial path warns before completion', () => {
  const b = L.outline(meadow, '#../.../...');
  b[meadow.h(3, 2)] = PATH;
  const s = L.inspect(meadow, b);
  assert.equal(s.cycles, 1); assert.equal(s.components, 2); assert.equal(s.problem, 'early');
});
test('a marked dead end highlights exactly the trapped dot', () => {
  const s = L.inspect(small, play(small, [0], [small.v(0, 0)]));
  assert.equal(s.problem, 'trapped'); assert.deepEqual(s.badDots, [0]);
});
test('a clue cannot use more paths than printed', () => {
  const g = L.graph('0./..'), s = L.inspect(g, play(g, [0]));
  assert.equal(s.problem, 'count'); assert.equal(s.cells[0].broken, true); assert.equal(s.lit, 0);
});
test('too many crosses around a house make the count impossible', () => {
  const g = L.graph('3./..'), s = L.inspect(g, play(g, [], [0, g.v(0, 1)]));
  assert.equal(s.cells[0].open, 2); assert.equal(s.problem, 'count');
});
test('history isolates edited snapshots and coalesces no-ops', () => {
  const b = blank(small), h = L.history(small, b);
  assert.equal(h.commit(b), false); assert.equal(h.canUndo, false);
  b[0] = PATH; assert.ok(h.commit(b)); b[0] = CROSS;
  h.board[0] = EMPTY; assert.equal(h.board[0], PATH);
  assert.ok(h.undo()); assert.equal(h.board[0], EMPTY); assert.ok(h.redo()); assert.equal(h.board[0], PATH);
});
test('history discards redo after branching and respects bounded memory', () => {
  const h = L.history(small, blank(small), 2);
  for (let i = 0; i < 4; i++) h.commit(play(small, [i]));
  assert.ok(h.undo()); assert.ok(h.undo()); assert.ok(!h.undo());
  assert.ok(h.canRedo); h.commit(play(small, [7])); assert.ok(!h.redo());
});
test('edge serialization fails closed for corrupted progress', () => {
  const b = play(small, [0], [5]);
  assert.deepEqual(L.decode(small, L.encode(small, b)), b);
  for (const raw of ['1', '0'.repeat(13), '9'.repeat(12), null, {}, Array(12).fill(0)]) assert.equal(L.decode(small, raw), null);
});
test('save restoration tolerates absent, invalid, oversized and future data', () => {
  const expected = restore(null, 1, false);
  for (const raw of ['{', 'null', '{"version":2,"index":8}', ' '.repeat(24000) + '{"version":1,"index":4}']) {
    assert.deepEqual(restore(raw, 1, false), expected);
  }
  assert.equal(expected.boards.length, levels.length);
});
test('save restoration checks each slot without deleting valid siblings', () => {
  const data = restore(null, 0, true);
  data.index = 99; data.lang = 'zh'; data.sound = 'yes'; data.cleared = [0, true, 'true'];
  data.boards[0] = 'oops'; data.boards[1] = '2'.repeat(40);
  const pref = restore(JSON.stringify(data), 1, false);
  assert.equal(pref.index, 0); assert.equal(pref.lang, 1); assert.equal(pref.sound, false);
  assert.equal(pref.motion, true); assert.deepEqual(pref.cleared.slice(0, 3), [false, true, false]);
  assert.equal(pref.boards[0], restore(null, 1, false).boards[0]); assert.equal(pref.boards[1], '2'.repeat(40));
});
test('hit testing covers all four outer borders', () => {
  assert.equal(L.hit(small, .5, -.05), small.h(0, 0));
  assert.equal(L.hit(small, 1.5, 2.14), small.h(2, 1));
  assert.equal(L.hit(small, -.1, .5), small.v(0, 0));
  assert.equal(L.hit(small, 2.1, 1.5), small.v(1, 2));
});
test('missing a target never selects an unrelated edge', () => {
  for (const [x, y] of [[.5, .5], [0, 0], [1, 1], [4, 2], [-1, 1], [NaN, 0], [Infinity, 0]]) {
    assert.equal(L.hit(small, x, y), -1);
  }
});
test('keyboard rotation always stays on a legal edge at borders', () => {
  for (const e of meadow.edges) {
    const next = meadow.edges[L.move(meadow, e.id, 'r')];
    assert.notEqual(next.vertical, e.vertical);
  }
  assert.equal(L.move(meadow, 0, 'ArrowLeft'), 0);
  assert.equal(L.move(meadow, 0, 'ArrowDown'), 3);
});
test('interpolated fast drag paints a connected corner and a reversal only once', () => {
  const source = blank(meadow), route = stroke(meadow, source, PATH);
  for (const [x, y] of [[0, 0], [3, 0], [3, 2], [3, 0], [0, 0]]) route.add({ x, y });
  assert.deepEqual(route.board, play(meadow, [0, 1, 2, meadow.v(0, 3), meadow.v(1, 3)]));
  assert.deepEqual(source, blank(meadow));
});
test('a dragging eraser preserves crosses on its way', () => {
  const route = stroke(meadow, play(meadow, [0, 2], [1]), PATH);
  route.add({ x: .5, y: 0 }); route.add({ x: 2.8, y: 0 });
  assert.deepEqual(route.board, play(meadow, [], [1]));
});
test('marking works independently of path drawing', () => {
  const route = stroke(meadow, blank(meadow), CROSS);
  route.add({ x: 2, y: 1.4 }); route.add({ x: 2, y: 2.49 });
  assert.deepEqual(route.board, play(meadow, [], [meadow.v(1, 2), meadow.v(2, 2)]));
});
test('a hint repairs a conflicting mark before giving a new step', () => {
  const g = L.graph('22/22'), expected = L.outline(g, '##/##');
  assert.deepEqual(L.hint(g, play(g, [], [0]), expected), { id: 0, value: EMPTY, reason: 'eraseCross' });
  const center = g.h(1, 1);
  assert.deepEqual(L.hint(g, play(g, [center]), expected), { id: center, value: EMPTY, reason: 'erasePath' });
});
test('a solved board never receives another hint', () => {
  const route = L.outline(small, '##/##');
  assert.equal(L.hint(small, route, route), null);
  assert.throws(() => L.hint(small, blank(small), blank(small)), TypeError);
});

test('progress codes round-trip every board without leaking preferences', () => {
  const prefs = restore(null, 1, true);
  const graph = L.graph(levels[0].spec);
  prefs.boards[0] = L.encode(graph, L.outline(graph, levels[0].shape));
  const code = progressStamp(prefs);
  assert.match(code, /^LL1:/);
  assert.deepEqual(readProgressStamp(code), prefs.boards);
  assert.throws(() => readProgressStamp(code + 'x'), /Invalid progress/);
  assert.throws(() => readProgressStamp('LL1:0'), /Invalid progress/);
});

test('progress preview lists changed boards and solved counts without editing local state', () => {
  const prefs = restore(null, 1, false), backup = restore(null, 0, true);
  prefs.cleared[3] = true;
  for (const i of [0, 23]) {
    const g = L.graph(levels[i].spec);
    backup.boards[i] = L.encode(g, L.outline(g, levels[i].shape));
  }
  const original = JSON.stringify(prefs);
  const preview = previewProgress('  ' + progressStamp(backup) + '\n', prefs);
  assert.deepEqual(preview.changed, [0, 23]);
  assert.deepEqual(preview.solved, [0, 23]);
  assert.ok(preview.cleared[0] && preview.cleared[3] && preview.cleared[23]);
  assert.deepEqual(preview.boards, backup.boards);
  assert.equal(JSON.stringify(prefs), original);
});
test('the same code is a no-op; identical boards require no history reset', () => {
  const prefs = restore(null, 1, false);
  const preview = previewProgress(progressStamp(prefs), prefs);
  assert.deepEqual(preview.changed, []);
  assert.notEqual(preview.boards, prefs.boards);
});
test('a malformed last board invalidates the entire preview', () => {
  const prefs = restore(null, 1, true), code = progressStamp(prefs);
  for (const value of [code.slice(0, -1) + '!', null, 'LL1:', 'LL1:' + '0'.repeat(24000)]) {
    assert.throws(() => previewProgress(value, prefs), TypeError);
    assert.equal(progressStamp(prefs), code);
  }
});

test('a corner 3 forces a path while a corner 1 forces an exclusion', () => {
  for (const [spec, shape, reason, value] of [
    ['3./..', '##/.#', 'corner3', PATH],
    ['1./..', '.#/.#', 'corner1', CROSS]
  ]) {
    const g = L.graph(spec), answer = L.outline(g, shape);
    assert.deepEqual(L.hint(g, blank(g), answer), { id: 0, value, reason, cell: 0 });
  }
});
