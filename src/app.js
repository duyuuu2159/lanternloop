/* UI controller. No network, service worker, module loader or external assets. */
(() => {
  'use strict';
  const L = window.Loop, { levels, chapters } = window.Book;
  const $ = id => document.getElementById(id), board = $('board'), dialog = $('panel');
  const key = 'lanternloop.v1', reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let storage = true, saved = null;
  try { saved = localStorage.getItem(key); } catch { storage = false; }
  const prefs = Player.restore(saved, /^zh/i.test(navigator.language) ? 1 : 0, !reduced.matches);
  const t = (en, zh) => prefs.lang ? zh : en;
  const num = n => String(n).padStart(2, '0');
  const completed = () => prefs.cleared.filter(Boolean).length;
  let g, level, answer, log, village, status, mode, proposal, audio, cursor, stroke, owner;
  const histories = [];
  function store() {
    prefs.boards[prefs.index] = L.encode(g, log.board);
    if (storage) {
      try { localStorage.setItem(key, JSON.stringify(prefs)); }
      catch { storage = false; }
    }
  }
  function icon(el, symbol) { el.querySelector('use').setAttribute('href', '#i-' + symbol); }
  function label(id, text) {
    const el = $(id);
    el.title = text;
    el.setAttribute('aria-label', text);
    const span = el.querySelector('span');
    if (span) span.textContent = text;
  }
  function chime(kind) {
    if (!prefs.sound) return;
    try {
      audio ||= new AudioContext();
      if (audio.state === 'suspended') audio.resume().catch(() => {});
      const notes = kind === 'won' ? [392, 493.88, 587.33, 784] : [kind === 'lit' ? 659.25 : kind === 'erase' ? 293.66 : 440];
      notes.forEach((freq, i) => {
        const start = audio.currentTime + i * .135;
        const oscillator = audio.createOscillator(), gain = audio.createGain();
        oscillator.frequency.value = freq;
        gain.gain.setValueAtTime(.0001, start);
        gain.gain.exponentialRampToValueAtTime(.075, start + .009);
        gain.gain.exponentialRampToValueAtTime(.0001, start + .57);
        oscillator.connect(gain).connect(audio.destination);
        oscillator.start(start); oscillator.stop(start + .62);
      });
    } catch { prefs.sound = false; options(); }
  }

  let paintId;
  function landscape() {
    cancelAnimationFrame(paintId);
    paintId = requestAnimationFrame(() => {
      const screen = $('scape'), scale = Math.min(2, devicePixelRatio || 1, 3200 / innerWidth, 2800 / innerHeight);
      screen.width = Math.round(innerWidth * scale);
      screen.height = Math.round(innerHeight * scale);
      Night.paint(screen.getContext('2d'), screen.width, screen.height, prefs.index, false, status.solved);
    });
  }
  window.addEventListener('resize', landscape);
  for (let i = 0; i < 30; i++) {
    const mote = document.createElement('i');
    mote.style.cssText = `left:${(i * 37) % 100}%;top:${15 + i * 51 % 83}%;animation-delay:-${i * 1.8}s;animation-duration:${5 + i % 6}s`;
    $('motes').append(mote);
  }
  function options() {
    document.documentElement.lang = t('en', 'zh-CN');
    document.documentElement.classList.toggle('still', !prefs.motion);
    $('lang').textContent = t('中文', 'EN');
    $('lang').setAttribute('aria-label', t('切换到中文', 'Switch to English'));
    $('options').setAttribute('aria-label', t('Game options', '游戏选项'));
    label('help', t('How to play', '玩法'));
    label('motion', prefs.motion ? t('Reduce motion', '减少动态效果') : t('Allow motion', '开启动效'));
    label('sound', prefs.sound ? t('Mute sound', '关闭音效') : t('Enable sound', '开启音效'));
    icon($('sound'), prefs.sound ? 'volume' : 'mute');
    icon($('motion'), prefs.motion ? 'move' : 'still');
    label('close', t('Close', '关闭'));
    label('draw', t('Path', '画线'));
    label('mark', t('Mark', '标记'));
    label('reset', t('Restart village', '重置本关'));
    label('undo', t('Undo', '撤销'));
    label('redo', t('Redo', '重做'));
    label('dismiss', t('Dismiss hint', '取消提示'));
    label('postcard', t('Postcard', '明信片'));
    label('replay', t('Replay', '重玩'));
    label('next', prefs.index === levels.length - 1 ? t('Map', '地图') : t('Next', '下一关'));
    $('chapter').textContent = chapters[Math.floor(prefs.index / 6)][prefs.lang];
    $('number').textContent = num(prefs.index + 1) + ' / ' + levels.length;
    $('atlas').title = t('Choose village', '选择关卡');
    $('atlas').setAttribute('aria-label', $('atlas').title + ' · ' + $('chapter').textContent + ' · ' + $('number').textContent);
    $('title').textContent = level.name[prefs.lang];
    $('title').classList.toggle('long', $('title').textContent.length >= 11);
    document.title = $('title').textContent + ' · LanternLoop';
    $('play').setAttribute('aria-label', t('Puzzle', '谜题'));
    board.setAttribute('aria-label', t('Village board ', '村落棋盘 ') + g.n + ' × ' + g.n);
    $('keyboard').textContent = t('Arrows move. R rotates. Space toggles a path, X a cross, Delete clears. Tab exits.',
      '方向键移动，R 切换方向，空格画线，X 标记，Delete 清除，Tab 离开。');
  }

  function advice() {
    const i = prefs.index;
    const errors = {
      branch: t('Too many paths meet here. A dot may have only two paths or none.', '红点处出现岔路。每个点只能连接两条线，或一条也不连。'),
      trapped: t('A cross has trapped a loose end. Clear it or change the path.', '标记挡住了路的尽头。去掉标记，或改变路线。'),
      count: t('A red house has too many paths or too few sides left open.', '红色房屋的边线太多，或剩余空边不够。'),
      early: t('The loop closed too soon. Open it to include the remaining paths.', '小路提前闭合了。打开一处缺口，把其他路段也连起来。')
    };
    const hints = {
      erasePath: t('This path is not on the unique route. Remove the highlighted edge.', '这段路不在唯一解中。请擦掉高亮的线。'),
      eraseCross: t('The route needs this side. Clear the highlighted cross.', '小路需要经过这里。请擦掉高亮的叉号。'),
      mustUse: t('This house needs every remaining side. Draw the highlighted one.', '这户人家还需要所有空边。画上高亮的那一边。'),
      continue: t('This loose end has just one way out. Continue along the highlight.', '这个端点只有一条出路。沿高亮边继续画。'),
      enough: t('This house has enough paths. Mark its unused side with a cross.', '这户人家的边线已够。给高亮的空边打叉。'),
      zero: t('No paths can touch a zero. Mark the highlighted side with a cross.', '数字 0 的四周不能画线。给高亮的边打叉。'),
      full: t('Two paths already meet at this dot. Cross out the spare edge.', '这个点已连着两条线。给多余的边打叉。'),
      dead: t('A path here would end in a dead end. Mark it with a cross.', '在这里画线会走进死路。给它打个叉。'),
      corner3: t('A corner 3 needs both outer edges. Draw this one.', '角上的 3 需要两条外边。请画上高亮的这一边。'),
      corner1: t('The outer edges of a corner come in pairs. A 1 cannot use both, so mark this one.', '角上的两条外边必须成对出现，1 不能同时用两条，给这条打叉。'),
      premature: t('This edge would close the loop too soon. Mark it with a cross.', '这条线会让小路提前闭合。给它打个叉。'),
      route: t('A step from the unique solution: draw the highlighted path.', '来自唯一解的一步：画上这条高亮的小路。')
    };
    const lessons = [
      t('The first few paths are lit. Tap or drag between dots to continue.', '轻点虚线或沿路拖动，接续已点亮的小路。'),
      t('A zero needs no paths. Use Mark to rule out all four sides.', '数字 0 周围不能画线。用「标记」排除它的四条边。'),
      t('A dot can have two paths or none. Three would make a fork.', '一个点只能连两条边，或者不连。三条边会形成岔路。'),
      t('Trees carry no number. Any of their sides can be part of the loop.', '树木没有数字限制。它的任意一边都可以画线。'),
      t('A corner house marked 1 cannot use either outer edge.', '角上的 1 不能用两条外边中的任何一条。'),
      t('Leave a gap if closing a loop would strand another path.', '如果闭环会让其他路段落单，就先留一个缺口。')
    ];
    let kind = '', sign = 'lantern', message;
    if (status.solved) {
      kind = 'cheer'; sign = 'check';
      message = completed() === levels.length ? t('All 24 villages are glowing. Take a postcard home.', '二十四座村落已全部点亮。留一张明信片带回家吧。') :
        t('A single loop! Your village postcard is ready.', '小路连成一环。你的村落明信片已备好。');
    } else if (proposal) {
      kind = 'tip'; sign = 'hint'; message = hints[proposal.reason];
    } else if (status.problem) {
      kind = 'warn'; sign = 'alert'; message = errors[status.problem];
    } else if (status.lit === g.total) {
      message = t('All the windows glow. Now join the loose ends in one loop.', '灯火已齐。把孤立的端点连成一个环吧。');
    } else if (mode === L.CROSS) {
      message = t('Crosses rule out edges. Tap a cross again to erase it.', '用叉号排除不走的边，再点一次可以擦除。');
    } else {
      message = lessons[i] || [
        t('A loose end with just one open edge must follow it.', '如果端点只剩一条出路，就顺着它继续画。'),
        t('Two paths at a dot? Mark the remaining edges with crosses.', '一个点已有两条边？给剩余的边打叉。'),
        t('Try marking the spare sides of lit houses before drawing again.', '试着先给亮灯房屋多余的边打叉，再继续画。'),
        t('The hint lantern proposes one move. You decide whether to use it.', '「提示」只会先给出建议，是否采纳由你决定。')
      ][i % 4];
    }
    $('advice').className = kind;
    icon($('advice'), sign);
    $('message').textContent = message;
    $('dismiss').hidden = !proposal;
    label('hint', proposal ? t('Apply', '采纳') : t('Hint', '提示'));
    icon($('hint'), proposal ? 'check' : 'hint');
  }

  function readEdge() {
    if (document.activeElement !== board) return;
    const e = g.edges[cursor];
    const names = t(['empty', 'path', 'cross'], ['空边', '小路', '叉号']);
    const neighbors = e.cells.map(id => {
      const cell = g.cells[id], matches = status.cells[id].paths;
      return cell.clue === null ? t('trees', '树木') : t(`${matches} of ${cell.clue}`, `已画${matches}，需要${cell.clue}`);
    });
    const where = e.vertical ? t('Vertical', '竖边') : t('Horizontal', '横边');
    $('readout').textContent = where + t(`, row ${e.r + 1}, column ${e.c + 1}, `, `，第${e.r + 1}行第${e.c + 1}列，`) +
      names[log.board[cursor]] + '. ' + neighbors.join('; ');
  }

  function render(previous, effects = true) {
    const b = log.board;
    status = L.inspect(g, b);
    if (status.solved) prefs.cleared[prefs.index] = true;
    village.update(b, status, proposal);
    document.body.classList.toggle('won', status.solved);
    $('tools').hidden = status.solved;
    $('victory').hidden = !status.solved;
    $('undo').disabled = !log.canUndo;
    $('redo').disabled = !log.canRedo;
    $('draw').setAttribute('aria-pressed', mode === L.PATH);
    $('mark').setAttribute('aria-pressed', mode === L.CROSS);
    $('objective').innerHTML = status.solved ? level.verse[prefs.lang] : t(
      'Draw <strong>one closed loop</strong>. Each number tells you how many sides of that house to light.',
      '沿虚线画出<strong>一个闭环</strong>。屋上的数字表示它四周需要点亮的边数。');
    $('lit').textContent = status.lit + ' / ' + g.total + t(' lit', ' 户已亮');
    $('ticks').innerHTML = '<i class="done"></i>'.repeat(status.lit) + '<i></i>'.repeat(g.total - status.lit);
    if (status.solved) village.focus(-1);
    advice(); readEdge();
    if (effects && previous) {
      if (status.solved !== previous.solved) landscape();
      chime(status.solved ? 'won' : status.lit > previous.lit ? 'lit' : status.lit < previous.lit ? 'erase' : 'draw');
    }
    store();
  }
  function select(index) {
    cancelStroke(); prefs.index = index;
    level = levels[index]; g = L.graph(level.spec);
    answer = L.outline(g, level.shape);
    log = histories[index] ||= L.history(g, L.decode(g, prefs.boards[index]));
    proposal = null; mode = L.PATH; cursor = 0;
    village = Village.mount(board, g);
    options(); render(); landscape();
    window.scrollTo(0, 0);
  }
  function apply(b) {
    const wasProposal = !!proposal;
    proposal = null;
    if (log.commit(b)) render(status);
    else if (wasProposal) render();
    else village.update(log.board, status, null);
  }
  function edit(id, value) {
    const b = log.board;
    b[id] = b[id] === value ? L.EMPTY : value;
    apply(b);
  }
  function setMode(value) {
    if (stroke || status.solved) return;
    mode = value; proposal = null; render();
  }
  function travel(way) {
    if (stroke) return;
    proposal = null;
    if (log[way]()) render(status);
    else render();
  }
  function restart() {
    if (stroke) return;
    mode = L.PATH; apply(L.initial(g, level));
  }
  function acceptHint() {
    if (!proposal || stroke) return;
    const b = log.board;
    cursor = proposal.id; b[proposal.id] = proposal.value; apply(b);
  }
  function hint() {
    if (stroke || status.solved) return;
    if (proposal) return acceptHint();
    proposal = L.hint(g, log.board, answer);
    cursor = proposal.id;
    village.focus(-1);
    render();
  }
  function cancelStroke() {
    if (!stroke) return;
    stroke = null; owner = null;
    village.update(log.board, status, proposal);
  }
  const eventPoint = e => village.point(e.clientX, e.clientY);
  const eventEdge = p => L.hit(g, p.x, p.y);
  board.addEventListener('contextmenu', e => e.preventDefault());
  board.addEventListener('pointerdown', e => {
    if (e.button !== 0 && e.button !== 2 || stroke || !e.isPrimary || status.solved || dialog.open) return;
    const pt = eventPoint(e);
    e.preventDefault();
    if (proposal && eventEdge(pt) === proposal.id) { acceptHint(); return; }
    board.setPointerCapture(e.pointerId); owner = e.pointerId;
    village.focus(-1);
    stroke = Player.stroke(g, log.board, e.button === 2 ? L.CROSS : mode);
    stroke.add(pt);
    village.update(stroke.board, L.inspect(g, stroke.board), null);
  });
  board.addEventListener('pointermove', e => {
    if (status.solved) return;
    const p = eventPoint(e);
    if (!stroke) {
      if (e.pointerType === 'mouse') village.focus(eventEdge(p));
      return;
    }
    if (e.pointerId !== owner) return;
    const last = stroke.last;
    stroke.add(p);
    if (last !== stroke.last) village.update(stroke.board, L.inspect(g, stroke.board), null);
  });
  board.addEventListener('pointerleave', () => {
    if (!board.matches(':focus-visible')) village.focus(-1);
  });
  board.addEventListener('pointerup', e => {
    if (!stroke || e.pointerId !== owner) return;
    stroke.add(eventPoint(e));
    const result = stroke.board;
    if (stroke.last !== -1) cursor = stroke.last;
    stroke = null; owner = null;
    apply(result);
  });
  for (const event of ['lostpointercapture', 'pointercancel']) {
    board.addEventListener(event, e => { if (e.pointerId === owner) cancelStroke(); });
  }
  window.addEventListener('blur', cancelStroke);
  board.addEventListener('focus', () => { village.focus(cursor); readEdge(); });
  board.addEventListener('blur', () => village.focus(-1));
  document.addEventListener('keydown', e => {
    if (dialog.open || e.altKey || stroke) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (e.ctrlKey || e.metaKey) {
      if (k === 'z' || k === 'y') {
        e.preventDefault(); travel(k === 'y' || e.shiftKey ? 'redo' : 'undo');
      }
      return;
    }
    if (k === 'Escape' && proposal) { proposal = null; render(); return; }
    if (e.target !== board || status.solved) return;
    if (k.startsWith('Arrow') || ['h', 'v', 'r'].includes(k)) {
      cursor = L.move(g, cursor, k);
    } else if (k === ' ' || k === 'Enter') edit(cursor, L.PATH);
    else if (k === 'x') edit(cursor, L.CROSS);
    else if (k === 'Delete' || k === 'Backspace') edit(cursor, L.EMPTY);
    else return;
    e.preventDefault(); village.focus(status.solved ? -1 : cursor); readEdge();
  });

  function panel(title, html) {
    $('heading').textContent = title;
    $('content').innerHTML = html;
    dialog.showModal();
    dialog.scrollTop = 0;
  }
  function atlas() {
    const list = chapters.map((chapter, i) => {
      const buttons = levels.slice(i * 6, i * 6 + 6).map((l, j) => {
        const id = i * 6 + j, done = prefs.cleared[id];
        const name = num(id + 1) + ' ' + l.name[prefs.lang] + (done ? t(' · Cleared', ' · 已通关') : '');
        return `<button data-level="${id}" class="${done ? 'finished' : ''}" title="${name}" aria-label="${name}"
          ${id === prefs.index ? 'aria-current="step"' : ''}>${num(id + 1)}
          ${done ? '<svg aria-hidden="true"><use href="#i-check"/></svg>' : ''}</button>`;
      }).join('');
      return `<h3>${chapter[prefs.lang]}<span class="gridSize">${i + 4} × ${i + 4}</span></h3><div class="group">${buttons}</div>`;
    }).join('');
    const line = storage ? t('Progress saves automatically in this browser.', '进度自动保存在此浏览器中。') :
      t('Storage unavailable. Progress lasts until this page closes or reloads.', '存储不可用。关闭或刷新此页会丢失进度。');
    panel(t('Village map', '村落地图'), `<p>${completed()} / ${levels.length} ${t('cleared', '关已完成')}</p>${list}
      <button id="progressCode" class="plain progress-link">${t('Share progress code', '分享进度码')}</button>
      <p class="fine">${line}</p>`);
    for (const button of $('content').querySelectorAll('[data-level]')) {
      button.addEventListener('click', () => { dialog.close(); select(Number(button.dataset.level)); });
    }
    $('progressCode').onclick = progress;
  }
  function progress() {
    const code = Player.progressStamp(prefs);
    panel(t('Progress code', '进度码'), `<p>${t('This code contains only your board states. It has no account, device or language data.',
      '进度码只包含各关棋盘状态，不含账号、设备或语言信息。')}</p>
      <label id="codeLabel" for="progressField">${t('Copy your code first, or paste a backup to preview it.', '先复制本机进度码备份，或粘贴另一份进度码查看差异。')}</label>
      <input id="progressField" class="code" maxlength="24000" autocomplete="off" spellcheck="false" aria-describedby="progressFeedback">
      <div class="line"><button id="copyProgress" class="plain">${t('Copy', '复制')}</button>
      <button id="loadProgress" class="primary">${t('Preview', '预览差异')}</button></div>
      <p id="progressFeedback" class="fine" role="status" aria-atomic="true"></p>
      <div id="confirmLine" class="line" hidden>
        <button id="cancelProgress" class="plain">${t('Cancel', '取消')}</button>
        <button id="confirmProgress" class="primary">${t('Replace boards', '确认替换棋盘')}</button>
      </div>`);
    const field = $('progressField'), feedback = $('progressFeedback');
    let pending = null;
    function clearPreview() {
      pending = null;
      $('confirmLine').hidden = true;
      field.removeAttribute('aria-invalid');
      feedback.textContent = '';
    }
    field.value = code; field.select();
    field.oninput = clearPreview;
    field.onkeydown = event => {
      if (event.key === 'Enter' && !event.isComposing) { event.preventDefault(); $('loadProgress').click(); }
    };
    $('copyProgress').onclick = async () => {
      clearPreview();
      const text = field.value;
      try {
        await navigator.clipboard.writeText(text);
        if (field.value === text && !pending) feedback.textContent = t('Copied.', '已复制。');
      } catch {
        if (field.value !== text || pending) return;
        field.focus(); field.select();
        feedback.textContent = t('Code selected. Copy it manually.', '已选中进度码，请手动复制。');
      }
    };
    $('loadProgress').onclick = () => {
      clearPreview();
      try {
        const preview = Player.previewProgress(field.value, prefs);
        const count = preview.changed.length, solved = preview.solved.length;
        if (!count) {
          feedback.textContent = t('All boards already match. Nothing will change.', '所有棋盘都与本机一致，无需替换。');
          return;
        }
        const ids = preview.changed.map(i => num(i + 1)).join(t(', ', '、'));
        feedback.textContent = t(
          `${solved} solved in this code. Replace ${count} board(s): ${ids}. Only their undo history will be cleared. Badges stay.`,
          `进度码中已解出 ${solved} 关。将替换 ${count} 关：${ids}。仅清除这些关卡的撤销记录，保留本机通关徽记。`);
        pending = { text: field.value, preview };
        $('confirmLine').hidden = false;
        $('confirmLine').scrollIntoView({ block: 'nearest' });
      } catch {
        feedback.textContent = t('That progress code is invalid. No boards changed.', '进度码无效。原有棋盘未改动。');
        field.setAttribute('aria-invalid', 'true');
        field.focus();
      }
    };
    $('cancelProgress').onclick = () => {
      clearPreview(); field.value = code; field.focus(); field.select();
      feedback.textContent = t('Cancelled. Your code is selected.', '已取消，已选中本机进度码。');
    };
    $('confirmProgress').onclick = () => {
      if (!pending || pending.text !== field.value) { clearPreview(); return; }
      const { boards, cleared, changed } = pending.preview;
      prefs.boards = boards;
      prefs.cleared = cleared;
      for (const index of changed) delete histories[index];
      // select() creates the new log and render() persists it. Calling store()
      // first would replace the imported active board with the old log.
      dialog.close(); select(prefs.index);
      board.focus({ preventScroll: true });
    };
  }
  function help() {
    const demo = (paths, clue, title) => `<div class="rules"><svg aria-hidden="true" viewBox="0 0 60 60">
      <path d="M8 8H52V52H8Z" stroke="#82a5a7" stroke-width="2" stroke-dasharray="2 5" fill="none"/>
      <path d="${paths}" fill="none" stroke="#ffce73" stroke-linejoin="round" stroke-width="4"/>
      <text text-anchor="middle" x="30" y="38" font-family="Georgia,serif" font-size="24" fill="#ffdda1">${clue}</text>
      ${[8, 52].flatMap(x => [8, 52].map(y => `<circle cx="${x}" cy="${y}" r="3" fill="#ffe6b2"/>`)).join('')}
      </svg><p>${title}</p></div>`;
    panel(t('How to play', '玩法'), demo('M8 8H52V52', '2', t(
      'Light each house using <strong>exactly</strong> the number of sides shown. Trees have no target. A zero needs no paths.',
      '屋上的数字等于它四周<strong>恰好</strong>需要的边数。树木不限边数；0 的四周一条线也不能有。')) +
      demo('M8 8H52V52H8Z', '', t('Draw <strong>one closed loop</strong>. No forks, crossings or separate loops. Use two paths at a dot or none.',
        '画出<strong>一个闭环</strong>，不能分岔、交叉或多环。每个点连两条线，或一条也不连。')) +
      t(`<h3>Drawing</h3><p>Tap a dotted edge to draw or erase. Drag to paint several connected edges in one move. The first two boards start with editable paths.</p>
      <p>Right-click or choose <b>Mark</b> for an optional cross. Red marks signal a local conflict. <b>Hint</b> previews a single change; apply it or dismiss it.</p>
      <h3>Keyboard</h3><p>Tab to the board. Use arrow keys to move, <kbd>R</kbd> to rotate, <kbd>Space</kbd> to draw, <kbd>X</kbd> to mark and <kbd>Del</kbd> to clear. Undo with Ctrl/⌘ + Z, redo with Ctrl/⌘ + Shift + Z.</p>`,
      `<h3>画线与标记</h3><p>轻点虚线可以画线或擦除，拖动可一次画出相连的几条边。前两关的起始线段也可以修改。</p>
      <p>右键或选择<b>标记</b>，给不走的边打叉。红色表示局部冲突。<b>提示</b>只预览一步，可以采纳或取消。</p>
      <h3>键盘</h3><p>Tab 进入棋盘，方向键移动，<kbd>R</kbd> 切换方向，<kbd>空格</kbd> 画线，<kbd>X</kbd> 标记，<kbd>Del</kbd> 清除。Ctrl/⌘ + Z 撤销，Ctrl/⌘ + Shift + Z 重做。</p>`));
  }
  function postcard() {
    if (!status.solved) return;
    panel(t('Village postcard', '灯火明信片'), '');
    const card = Night.postcard(prefs.index, prefs.lang, g, log.board);
    card.setAttribute('role', 'img');
    card.setAttribute('aria-label', level.name[prefs.lang] + ' · ' + level.verse[prefs.lang]);
    const download = document.createElement('a');
    download.className = 'primary download';
    download.href = card.toDataURL('image/png');
    download.download = 'lanternloop-' + num(prefs.index + 1) + '-' + t('en', 'zh') + '.png';
    download.innerHTML = '<svg><use href="#i-save"/></svg>' + t('Save PNG', '保存 PNG');
    $('content').append(card, download);
  }
  $('draw').onclick = () => setMode(L.PATH);
  $('mark').onclick = () => setMode(L.CROSS);
  $('undo').onclick = () => travel('undo');
  $('redo').onclick = () => travel('redo');
  $('reset').onclick = $('replay').onclick = restart;
  $('hint').onclick = hint;
  $('dismiss').onclick = () => { proposal = null; render(); $('hint').focus(); };
  $('lang').onclick = () => { prefs.lang ^= 1; options(); render(); };
  $('motion').onclick = () => { prefs.motion = !prefs.motion; options(); store(); };
  $('sound').onclick = () => { prefs.sound = !prefs.sound; chime('lit'); options(); store(); };
  $('close').onclick = () => dialog.close();
  $('help').onclick = help;
  $('atlas').onclick = atlas;
  $('postcard').onclick = postcard;
  $('next').onclick = () => prefs.index < levels.length - 1 ? select(prefs.index + 1) : atlas();
  dialog.addEventListener('click', e => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.x || e.clientX > r.right || e.clientY < r.y || e.clientY > r.bottom) dialog.close();
  });
  reduced.addEventListener('change', e => { if (e.matches) { prefs.motion = false; options(); store(); } });
  select(prefs.index);
})();
