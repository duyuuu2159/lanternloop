/* The judge knows only the printed clues, never the author's route. */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Loop = factory();
})(globalThis, () => {
  'use strict';

  const EMPTY = 0, PATH = 1, CROSS = 2;

  function graph(spec) {
    const rows = typeof spec === 'string' ? spec.split('/') : [];
    const n = rows.length;
    if (n < 1 || n > 12 || rows.some(row => row.length !== n || !/^[.0-3]+$/.test(row))) {
      throw new TypeError('Expected a square of digits 0–3 and dots, rows separated by /');
    }
    const edges = [], dots = Array.from({ length: (n + 1) ** 2 }, () => []);
    const cells = [];
    const h = (r, c) => r * n + c;
    const v = (r, c) => n * (n + 1) + r * (n + 1) + c;
    for (const vertical of [false, true]) {
      for (let r = 0; r <= n - Number(vertical); r++) {
        for (let c = 0; c <= n - Number(!vertical); c++) {
          const a = r * (n + 1) + c, b = a + (vertical ? n + 1 : 1);
          const id = edges.length;
          edges.push({ id, r, c, vertical, a, b, cells: [] });
          dots[a].push(id);
          dots[b].push(id);
        }
      }
    }
    rows.forEach((row, r) => {
      [...row].forEach((ch, c) => {
        const around = [h(r, c), v(r, c + 1), h(r + 1, c), v(r, c)];
        const id = cells.length;
        cells.push({ id, r, c, clue: ch === '.' ? null : Number(ch), around });
        for (const i of around) edges[i].cells.push(id);
      });
    });
    return { n, spec, edges, dots, cells, h, v, total: cells.filter(c => c.clue !== null).length };
  }

  function validate(g, b) {
    if (!Array.isArray(b) || b.length !== g.edges.length || [...b].some(x => x !== EMPTY && x !== PATH && x !== CROSS)) {
      throw new TypeError('Invalid edge states');
    }
  }

  function encode(g, b) {
    validate(g, b);
    return b.join('');
  }

  function decode(g, value) {
    if (typeof value !== 'string' || value.length !== g.edges.length || /[^012]/.test(value)) return null;
    return [...value].map(Number);
  }

  function count(b, edges, value) {
    let out = 0;
    for (const i of edges) if (b[i] === value) out++;
    return out;
  }

  function inspect(g, b) {
    validate(g, b);
    let lit = 0;
    const cells = g.cells.map(({ clue, around }) => {
      const paths = count(b, around, PATH), open = count(b, around, EMPTY);
      const matched = clue !== null && paths === clue;
      if (matched) lit++;
      return { paths, open, matched, broken: clue !== null && (paths > clue || paths + open < clue) };
    });
    const degree = g.dots.map(es => count(b, es, PATH));
    const badDots = [], seen = new Set();
    let components = 0, cycles = 0;
    for (let i = 0; i < degree.length; i++) {
      if (degree[i] > 2 || (degree[i] === 1 && count(b, g.dots[i], EMPTY) === 0)) badDots.push(i);
      if (!degree[i] || seen.has(i)) continue;
      // A connected component contains a cycle precisely when |E| >= |V|.
      let nodes = 0, ends = 0;
      const stack = [i];
      while (stack.length) {
        const p = stack.pop();
        if (seen.has(p)) continue;
        seen.add(p);
        nodes++;
        ends += degree[p];
        for (const id of g.dots[p]) {
          if (b[id] !== PATH) continue;
          const e = g.edges[id];
          stack.push(e.a === p ? e.b : e.a);
        }
      }
      components++;
      if (ends >= nodes * 2) cycles++;
    }
    const solved = components === 1 && degree.every(d => d === 0 || d === 2) && lit === g.total;
    const problem = degree.some(d => d > 2) ? 'branch' :
      badDots.length ? 'trapped' : cells.some(c => c.broken) ? 'count' :
      !solved && cycles > 0 ? 'early' : null;
    return { solved, lit, cells, degree, badDots, components, cycles, problem };
  }

  // Convert an author's filled region to its outline, by parity on shared edges.
  function outline(g, shape) {
    const rows = typeof shape === 'string' ? shape.split('/') : [];
    if (rows.length !== g.n || rows.some(s => s.length !== g.n || /[^.#]/.test(s))) {
      throw new TypeError('Expected a matching square of #/.');
    }
    const b = g.edges.map(() => EMPTY);
    for (const { r, c, around } of g.cells) {
      if (rows[r][c] === '#') for (const id of around) b[id] ^= PATH;
    }
    return b;
  }

  function initial(g, level) {
    const b = g.edges.map(() => EMPTY);
    for (const id of level.start || []) b[id] = PATH;
    validate(g, b);
    return b;
  }

  // A hint is a proposal. Local deductions take priority over revealing a route.
  function hint(g, b, answer) {
    const report = inspect(g, b);
    if (report.solved) return null;
    validate(g, answer);
    if (!inspect(g, answer).solved) throw new TypeError('Invalid witness');
    for (const { id } of g.edges) {
      if (b[id] !== EMPTY && (b[id] === PATH) !== (answer[id] === PATH)) {
        return { id, value: EMPTY, reason: b[id] === PATH ? 'erasePath' : 'eraseCross' };
      }
    }
    for (const { id, clue, around } of g.cells) {
      if (clue === null) continue;
      const { paths, open } = report.cells[id];
      if (open && clue - paths === open) {
        return { id: around.find(i => !b[i]), value: PATH, reason: 'mustUse', cell: id };
      }
    }
    for (let dot = 0; dot < g.dots.length; dot++) {
      const free = g.dots[dot].filter(i => !b[i]);
      if (report.degree[dot] === 1 && free.length === 1) {
        return { id: free[0], value: PATH, reason: 'continue' };
      }
    }
    // At an outer corner the two boundary edges are used together or not at all.
    // A 3 cannot skip both; a 1 cannot use both.
    for (const { id, r, c, clue, around } of g.cells) {
      if (clue !== 1 && clue !== 3) continue;
      if ((r !== 0 && r !== g.n - 1) || (c !== 0 && c !== g.n - 1)) continue;
      const edge = [around[r === 0 ? 0 : 2], around[c === 0 ? 3 : 1]].find(i => b[i] === EMPTY);
      if (edge === undefined) continue;
      return { id: edge, value: clue === 3 ? PATH : CROSS, reason: clue === 3 ? 'corner3' : 'corner1', cell: id };
    }
    for (const { id, clue, around } of g.cells) {
      const { matched, open } = report.cells[id];
      if (matched && open) {
        return { id: around.find(i => !b[i]), value: CROSS, reason: clue ? 'enough' : 'zero', cell: id };
      }
    }
    for (let dot = 0; dot < g.dots.length; dot++) {
      const free = g.dots[dot].filter(i => !b[i]);
      if (!free.length) continue;
      if (report.degree[dot] === 2) return { id: free[0], value: CROSS, reason: 'full' };
      if (!report.degree[dot] && free.length === 1) return { id: free[0], value: CROSS, reason: 'dead' };
    }
    // Joining two live ends is illegal when it closes a smaller unfinished circuit.
    for (const { a, b: end, id } of g.edges) {
      if (b[id] || report.degree[a] !== 1 || report.degree[end] !== 1) continue;
      const trial = b.slice();
      trial[id] = PATH;
      if (inspect(g, trial).problem === 'early') return { id, value: CROSS, reason: 'premature' };
    }
    const missing = g.edges.filter(e => answer[e.id] === PATH && !b[e.id]);
    const pick = missing.find(e => report.degree[e.a] || report.degree[e.b]) || missing[0];
    return { id: pick.id, value: PATH, reason: 'route' };
  }

  // Coordinates are in grid units; house centres and exact intersections are not edges.
  function hit(g, x, y) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return -1;
    const dx = Math.abs(x - Math.round(x)), dy = Math.abs(y - Math.round(y));
    if (Math.min(dx, dy) > .275 || Math.max(dx, dy) < .08) return -1;
    const vertical = dx < dy;
    const c = vertical ? Math.round(x) : Math.floor(x), r = vertical ? Math.floor(y) : Math.round(y);
    if (c < 0 || r < 0 || c > g.n - Number(!vertical) || r > g.n - Number(vertical)) return -1;
    return vertical ? g.v(r, c) : g.h(r, c);
  }

  function move(g, id, key) {
    let { r, c, vertical } = g.edges[id];
    if (key === 'ArrowRight') c++;
    if (key === 'ArrowLeft') c--;
    if (key === 'ArrowDown') r++;
    if (key === 'ArrowUp') r--;
    if (key === 'v') vertical = true;
    if (key === 'h') vertical = false;
    if (key === 'r') vertical = !vertical;
    c = Math.max(0, Math.min(c, g.n - Number(!vertical)));
    r = Math.max(0, Math.min(r, g.n - Number(vertical)));
    return vertical ? g.v(r, c) : g.h(r, c);
  }

  // One commit per gesture. Callers can preview strokes without polluting history.
  function history(g, initialBoard, max = 200) {
    let current = encode(g, initialBoard);
    const past = [], future = [];
    return {
      get board() { return decode(g, current); },
      get canUndo() { return !!past.length; },
      get canRedo() { return !!future.length; },
      commit(next) {
        const value = encode(g, next);
        if (value === current) return false;
        past.push(current);
        if (past.length > max) past.shift();
        future.length = 0;
        current = value;
        return true;
      },
      undo() {
        if (!past.length) return false;
        future.push(current);
        current = past.pop();
        return true;
      },
      redo() {
        if (!future.length) return false;
        past.push(current);
        current = future.pop();
        return true;
      }
    };
  }

  return { EMPTY, PATH, CROSS, graph, encode, decode, inspect, outline, initial, hint, hit, move, history };
});
