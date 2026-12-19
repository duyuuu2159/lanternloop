'use strict';

/*
 * Offline verifier. Intentionally imports nothing from the game.
 * Search the dual: each CELL is either meadow or village, the infinite
 * exterior is meadow, and a route is the boundary between the two colours.
 * Every simple cycle gives exactly one such colouring, including orientation.
 */
function solve(spec, limit = 2) {
  const rows = typeof spec === 'string' ? spec.split('/') : [];
  const n = rows.length, len = n * n;
  if (!n || n > 12 || rows.some(s => s.length !== n || /[^.0-3]/.test(s))) throw TypeError('Bad clues');
  if (!Number.isSafeInteger(limit) || limit < 1) throw RangeError('Bad search limit');
  const idx = (r, c) => r < 0 || r >= n || c < 0 || c >= n ? -1 : r * n + c;
  const neighbors = [], boundary = [], tables = [], weights = new Uint16Array(len);

  function rule(indices, passes, weight) {
    const vars = indices.filter(i => i !== -1);
    const allowed = [];
    for (let bits = 0; bits < 2 ** vars.length; bits++) {
      let j = 0;
      const values = indices.map(i => i < 0 ? 0 : (bits >> j++) & 1);
      if (passes(...values)) allowed.push(bits);
    }
    tables.push({ vars, allowed });
    for (const i of vars) weights[i] += weight;
  }

  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const p = idx(r, c);
    const side = [idx(r, c - 1), idx(r, c + 1), idx(r + 1, c), idx(r - 1, c)];
    neighbors[p] = side.filter(i => i >= 0);
    if (neighbors[p].length < 4) boundary.push(p);
    if (rows[r][c] !== '.') {
      const number = Number(rows[r][c]);
      rule([p, ...side], (a, b, d, e, f) => (a ^ b) + (a ^ d) + (a ^ e) + (a ^ f) === number, 4);
    }
    if (r && c) {
      // Diagonal contact without an orthogonal bridge is a four-way junction.
      rule([p, p - 1, p - n, p - n - 1], (a, b, d, e) => a !== e || b !== d || a === b, 1);
    }
  }

  // Domain: 0 = unknown, 1 = meadow, 2 = village.
  function connected(values, color) {
    const seen = new Uint8Array(len);
    const todo = color === 1 ? boundary.slice() : [values.indexOf(color)];
    if (todo[0] < 0) return values.includes(0);
    while (todo.length) {
      const i = todo.pop();
      if (seen[i] || (values[i] && values[i] !== color)) continue;
      seen[i] = 1;
      for (const j of neighbors[i]) if (!seen[j]) todo.push(j);
    }
    return values.every((x, i) => x !== color || seen[i]);
  }

  function propagate(values) {
    let changed;
    do {
      changed = false;
      for (const { vars, allowed } of tables) {
        let known = 0, ones = 0;
        const all = (1 << vars.length) - 1;
        for (let j = 0; j < vars.length; j++) {
          const v = values[vars[j]];
          if (v) known |= 1 << j;
          if (v === 2) ones |= 1 << j;
        }
        let possible = 0, required = all, any = false;
        for (const pattern of allowed) {
          if ((pattern & known) !== ones) continue;
          any = true;
          possible |= pattern;
          required &= pattern;
        }
        if (!any) return false;
        if ((possible ^ required) === (all ^ known)) continue;
        for (let j = 0; j < vars.length; j++) {
          if (values[vars[j]] || ((possible ^ required) & (1 << j))) continue;
          values[vars[j]] = (required & (1 << j)) ? 2 : 1;
          changed = true;
        }
      }
    } while (changed);
    return connected(values, 1) && connected(values, 2);
  }

  let nodes = 0, depth = 0;
  const solutions = [];
  function visit(values, level) {
    nodes++;
    depth = Math.max(depth, level);
    if (!propagate(values)) return;
    let best = -1, score = -1;
    for (let i = 0; i < len; i++) {
      if (values[i]) continue;
      let s = weights[i];
      for (const j of neighbors[i]) if (values[j]) s += 4;
      if (s > score) { best = i; score = s; }
    }
    if (best === -1) {
      const filled = Array.from(values, v => v === 2 ? '#' : '.');
      solutions.push(rows.map((_, r) => filled.slice(r * n, (r + 1) * n).join('')).join('/'));
      return;
    }
    for (const color of [1, 2]) {
      const next = values.slice();
      next[best] = color;
      visit(next, level + 1);
      if (solutions.length >= limit) break;
    }
  }
  visit(new Uint8Array(len), 0);
  return { solutions, nodes, depth };
}

module.exports = { solve };
