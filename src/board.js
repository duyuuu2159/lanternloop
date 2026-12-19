/* Shared grid coordinates for artwork, hit testing and focus. */
(function (root) {
  'use strict';
  const size = 100;
  const pad = 42;
  const house = `
    <circle class="aura" r="52" fill="url(#litGlow)" />
    <ellipse cx="0" cy="31" rx="32" ry="4" fill="#030d19" opacity=".44"/>
    <path class="wall" d="M-26 -10H26V27H-26Z"/>
    <path class="inset" d="M-18 -9H18V27H-18Z"/>
    <path class="wood" d="M-25 -9V27M-18 -9V27M25 -9V27M18 -9V27M-28 26H28" fill="none" stroke-width="2.5"/>
    <g class="glass">
      <path d="M-23 -3H-20V16H-23ZM20 -3H23V16H20Z"/>
      <path d="M-29 28H29V30H-29Z"/>
    </g>
    <path class="wood" d="M-25 3H-18M-25 10H-18M25 3H18M25 10H18" fill="none" stroke-width="1.7"/>
    <path d="M-32 -12Q-28 -4 0 -5Q29 -4 32 -12Z" fill="#071322" opacity=".85"/>
    <path class="roof" d="M-36 -15Q-25 -14 -13 -25L-10 -29Q0 -26 10 -29L14 -25Q25 -14 36 -15L31 -10Q0 -5 -31 -10Z"/>
    <path class="tiling" d="M-35 -15Q-25 -14 -13 -25L-10 -29Q0 -26 10 -29L14 -25Q25 -14 35 -15M-13 -25Q0 -22 14 -25M0 -23V-13M-6 -23L-11 -13M6 -23L11 -13M-11 -23L-20 -14M11 -23L20 -14" fill="none" stroke-width="1.25"/>
    <path class="trim" d="M-37 -16Q-33 -11 0 -11Q33 -11 37 -16M-12 -30Q0 -27 12 -30" stroke-width="2.25" stroke-linecap="round" fill="none"/>
    <path class="finial" d="M-3 -30L0 -35L3 -30L0 -27Z"/>
    <path class="danger" d="M-28 34H28" stroke="#ff9080" stroke-width="3" stroke-linecap="round"/>
    <g class="smallLight">
      <path d="M-32 -11V3M32 -11V3" stroke="#b26732" stroke-width="1.5"/>
      <ellipse cx="-32" cy="-3" rx="3.3" ry="4" fill="#ffe79b"/>
      <ellipse cx="32" cy="-3" rx="3.3" ry="4" fill="#ffe79b"/>
    </g>`;
  const fir = `
    <path d="M-1 -32H1L2 19H-2Z" fill="#52737a"/>
    <path d="M0 -32L9 -14L5 -16L13 -3L7 -5L17 10L8 8L10 12L1 10L-6 13L-6 10L-17 12L-7 -4L-13 -2L-6 -16L-10 -14Z" fill="#1f5059"/>
    <path d="M0 -32L-10 -14L-6 -16L-13 -2L-7 -4L-17 12L-6 3L-2 1L-5 -1L-1 -9L-4 -9Z" fill="#477676"/>
    <path d="M0 -32L-10 -14L-6 -16L-13 -2L-7 -4L-17 12" fill="none" stroke="#62928d" stroke-width="1.15"/>`;
  function greenery(id) {
    const dir = id % 2 ? -1 : 1, span = id % 3 ? .8 : 1;
    return `<g class="tree" transform="scale(${dir} 1)">
      <ellipse cx="1" cy="18" rx="27" ry="3" fill="#020e19" opacity=".46"/>
      <g transform="translate(8,0) scale(${span})">${fir}</g>
      <g transform="translate(-11,7) scale(.59)">${fir}</g>
      <path d="M-24 18L-21 12L-16 11L-12 18ZM9 20L14 14L19 16L22 20Z" fill="#3b6167"/>
      <path d="M-25 -10L-24 -14L-23 -10L-20 -9L-23 -8L-24 -5L-25 -8L-28 -9Z" fill="#bd9d69"/>
      <circle cx="24" cy="1" r="1.5" fill="#b08d52"/>
    </g>`;
  }
  function corner(x, y, sx, sy) {
    return `<g transform="translate(${x} ${y}) scale(${sx} ${sy})">
      <path d="M3 41V18L18 3H42M10 43V22L22 10H43" fill="none" stroke="#d4ac6d" stroke-width="1.3"/>
      <path d="M10 4L16 10L10 16L4 10Z" fill="#e4bb79"/>
      <circle cx="43" cy="10" r="1.7" fill="#edc37e"/><circle cx="10" cy="43" r="1.7" fill="#edc37e"/>
    </g>`;
  }

  function mount(svg, g) {
    const n = g.n, extent = size * n, side = extent + 2 * pad;
    const end = side - 8;
    const edgeLine = e => {
      const x = e.c * size, y = e.r * size;
      return `M${x} ${y}${e.vertical ? 'v' : 'h'}100`;
    };
    svg.setAttribute('viewBox', `0 0 ${side} ${side}`);
    svg.innerHTML = `
      <defs>
        <radialGradient id="litGlow"><stop stop-color="#fda93f" stop-opacity=".42"/><stop offset="1" stop-color="#f7a435" stop-opacity="0"/></radialGradient>
        <linearGradient id="gold" x2="0" y2="1"><stop stop-color="#ffd778"/><stop offset="1" stop-color="#ffae48"/></linearGradient>
        <linearGradient id="slate" x2="0" y2="1"><stop stop-color="#417184"/><stop offset="1" stop-color="#14354b"/></linearGradient>
        <linearGradient id="clay" x2="0" y2="1"><stop stop-color="#e68b44"/><stop offset="1" stop-color="#8d3823"/></linearGradient>
      </defs>
      <path d="M26 8H${end - 18}L${end} 26V${end - 18}L${end - 18} ${end}H26L8 ${end - 18}V26Z"
        fill="none" stroke="#c5a465" stroke-width="1" opacity=".55"/>
      ${corner(5, 5, 1, 1)}${corner(side - 5, 5, -1, 1)}
      ${corner(5, side - 5, 1, -1)}${corner(side - 5, side - 5, -1, -1)}
      <g transform="translate(${pad},${pad})">
        <path class="basePaths" d="${g.edges.map(edgeLine).join('')}"/>
        ${g.cells.map(c => `<g data-cell="${c.id}" class="cabin" transform="translate(${(c.c + .5) * size} ${(c.r + .5) * size})">
          ${c.clue === null ? greenery(c.id) : house + `<text y="21" text-anchor="middle">${c.clue}</text>`}
        </g>`).join('')}
        ${g.edges.map(e => `<g class="edge" data-edge="${e.id}" transform="translate(${e.c * size} ${e.r * size}) rotate(${e.vertical ? 90 : 0})">
          <path class="trail" d="M0 0H100"/>
          <path class="core" d="M0 0H100"/>
          <path class="mark" d="M43 -7L57 7M57 -7L43 7"/>
          <path class="target" d="M15 0H85"/>
        </g>`).join('')}
        ${g.dots.map((_, id) => `<g data-dot="${id}" class="peg" transform="translate(${(id % (n+1)) * size} ${Math.floor(id / (n+1)) * size})">
          <circle r="6.25"/><circle r="2.45"/>
        </g>`).join('')}
      </g>`;
    const cells = [...svg.querySelectorAll('[data-cell]')];
    const edges = [...svg.querySelectorAll('[data-edge]')];
    const pegs = [...svg.querySelectorAll('[data-dot]')];
    function update(b, state, hint) {
      edges.forEach((el, id) => {
        el.classList.toggle('on', b[id] === 1);
        el.classList.toggle('blocked', b[id] === 2);
        el.classList.toggle('suggested', hint?.id === id);
      });
      cells.forEach((el, id) => {
        el.classList.toggle('lit', state.cells[id].matched);
        el.classList.toggle('wrong', state.cells[id].broken);
        el.classList.toggle('explained', hint?.cell === id);
      });
      pegs.forEach((el, id) => {
        el.classList.toggle('active', state.degree[id] > 0);
        el.classList.toggle('wrong', state.badDots.includes(id));
      });
    }
    function point(clientX, clientY) {
      const box = svg.getBoundingClientRect();
      const x = ((clientX - box.left) * side / box.width - pad) / size;
      const y = ((clientY - box.top) * side / box.height - pad) / size;
      return { x, y };
    }
    let cursor = -1;
    function focus(id) {
      if (id === cursor) return;
      edges[cursor]?.classList.remove('aim');
      cursor = id;
      edges[id]?.classList.add('aim');
    }
    return { update, point, focus };
  }
  root.Village = { mount };
})(globalThis);
