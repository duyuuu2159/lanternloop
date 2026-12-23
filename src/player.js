/* Input transactions and conservative restoration of untrusted local data. */
(function (root, create) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = create(require('./engine.js'), require('./levels.js'));
  else root.Player = create(root.Loop, root.Book);
})(globalThis, (L, book) => {
  'use strict';
  const { levels } = book;
  function restore(raw, lang, motion) {
    let data = {};
    try {
      const saved = typeof raw === 'string' && raw.length < 24000 && JSON.parse(raw);
      if (saved && saved.version === 1) data = saved;
    } catch { /* An interrupted write must never prevent starting a game. */ }
    const boards = levels.map((level, i) => {
      const graph = L.graph(level.spec);
      const saved = Array.isArray(data.boards) && data.boards[i];
      const start = L.decode(graph, saved) || L.initial(graph, level);
      return L.encode(graph, start);
    });
    return {
      version: 1,
      index: Number.isInteger(data.index) && levels[data.index] ? data.index : 0,
      lang: [0, 1].includes(data.lang) ? data.lang : lang,
      sound: data.sound === true,
      motion: typeof data.motion === 'boolean' ? data.motion : motion,
      cleared: levels.map((_, i) => Array.isArray(data.cleared) && data.cleared[i] === true),
      boards
    };
  }

  // A compact, portable progress code. It contains only validated board
  // states, never language, device information or review metadata.
  function progressStamp(prefs) {
    if (!prefs || !Array.isArray(prefs.boards) || prefs.boards.length !== levels.length) {
      throw new TypeError('Invalid progress');
    }
    const boards = prefs.boards.map((value, i) => {
      const graph = L.graph(levels[i].spec), board = L.decode(graph, value);
      if (!board) throw new TypeError('Invalid progress');
      return L.encode(graph, board);
    });
    return 'LL1:' + boards.join('.');
  }

  function readProgressStamp(raw) {
    if (typeof raw !== 'string' || raw.length > 24000 || !raw.startsWith('LL1:')) {
      throw new TypeError('Invalid progress');
    }
    const parts = raw.slice(4).split('.');
    if (parts.length !== levels.length) throw new TypeError('Invalid progress');
    const boards = parts.map((value, i) => {
      const graph = L.graph(levels[i].spec), board = L.decode(graph, value);
      if (!board) throw new TypeError('Invalid progress');
      return L.encode(graph, board);
    });
    return boards;
  }

  // Compare before changing any board. Completion badges are local
  // achievements, not part of an LL1 board-only code.
  function previewProgress(raw, prefs) {
    const boards = readProgressStamp(typeof raw === 'string' ? raw.trim() : raw);
    const changed = [], solved = [];
    levels.forEach((level, i) => {
      if (boards[i] !== prefs.boards[i]) changed.push(i);
      const graph = L.graph(level.spec);
      if (L.inspect(graph, L.decode(graph, boards[i])).solved) solved.push(i);
    });
    const cleared = levels.map((_, i) => prefs.cleared[i] || solved.includes(i));
    return { boards, changed, solved, cleared };
  }

  // Continuous strokes only paint touching edges. Reversing over the
  // same edge never toggles it a second time in the current gesture.
  function stroke(g, original, mode) {
    const board = original.slice(), visited = new Set();
    let previous, last = -1, value;
    function visit(x, y) {
      const id = L.hit(g, x, y);
      if (id < 0) return;
      if (last !== -1) {
        const { a, b } = g.edges[last], e = g.edges[id];
        if (a !== e.a && a !== e.b && b !== e.a && b !== e.b) return;
      }
      last = id;
      if (visited.has(id)) return;
      visited.add(id);
      if (value === undefined) value = board[id] === mode ? L.EMPTY : mode;
      if (value !== L.EMPTY || board[id] === mode) board[id] = value;
    }
    function add(point) {
      const { x, y } = point;
      if (!previous) visit(x, y);
      else {
        const dx = x - previous.x, dy = y - previous.y;
        const steps = Math.min(120, Math.ceil(Math.hypot(dx, dy) * 6));
        for (let j = 1; j <= steps; j++) visit(previous.x + dx * j / steps, previous.y + dy * j / steps);
      }
      previous = point;
    }
    return { board, add, get last() { return last; } };
  }
  return { restore, progressStamp, readProgressStamp, previewProgress, stroke };
});
