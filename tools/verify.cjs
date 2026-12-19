'use strict';
const assert = require('node:assert/strict');
const { solve } = require('./solver.cjs');
const L = require('../src/engine.js');
const { levels } = require('../src/levels.js');

for (const [i, level] of levels.entries()) {
  const g = L.graph(level.spec);
  const expected = L.outline(g, level.shape);
  assert.equal(L.inspect(g, expected).solved, true);
  const { solutions, nodes } = solve(level.spec);
  assert.deepEqual(solutions, [level.shape], 'Not uniquely solvable: ' + level.name[0]);
  const length = expected.filter(v => v === L.PATH).length;
  console.log(String(i + 1).padStart(2, '0'), level.name[0].padEnd(16), g.n + '×' + g.n, g.total,
    'clues,', length, 'edges,', nodes, 'search nodes, unique');
}
console.log('All', levels.length, 'routes pass both the edge judge and the independent cell solver.');
