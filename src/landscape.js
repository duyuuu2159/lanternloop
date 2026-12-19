/* Original cut-paper nightscapes. All drawing is local; no fonts or images fetched. */
(function (root) {
  'use strict';

  const seasons = [
    ['#081930', '#20566c', '#ecae81', '#47657d', '#244762', '#102e46', '#06192c', '#438786', '#dd8467'],
    ['#051c35', '#11616e', '#93bc9a', '#377488', '#235978', '#12394c', '#041d30', '#68a591', '#b6d687'],
    ['#170f29', '#674565', '#ffa669', '#995977', '#674866', '#332d4a', '#19172a', '#d0644a', '#ffbb65'],
    ['#0b1733', '#39537c', '#f3b9b3', '#607496', '#395979', '#1c3455', '#0a1832', '#8fb7c7', '#cce9f9']
  ];
  const tau = Math.PI * 2;
  function stream(seed) {
    return () => {
      seed = Math.imul(seed, 1664525) + 1013904223 | 0;
      return (seed >>> 0) / 4294967296;
    };
  }

  // Use a 900-unit tall scene for both small screens and large printed postcards.
  function paint(ctx, w, h, index, card = false, solved = false) {
    const H = 900, W = w * H / h, mobile = W < 950 && !card;
    const chapter = Math.floor(index / 6), winter = chapter === 3;
    const [top, blue, sunset, far, middle, near, ink, pine, accent] = seasons[chapter];
    const rand = stream(869 + 747 * index), rn = (a, b) => a + (b - a) * rand();
    const pick = array => array[Math.floor(rand() * array.length)];
    const C = ctx;
    C.save();
    C.scale(h / H, h / H);
    const box = (x, y, dx, dy, color) => { C.fillStyle = color; C.fillRect(x, y, dx, dy); };
    function ellipse(x, y, rx, ry, color, angle = 0) {
      C.beginPath();
      C.ellipse(x, y, rx, ry, angle, 0, tau);
      C.fillStyle = color; C.fill();
    }
    function path(points, color, width = 0) {
      C.beginPath();
      for (let j = 0; j < points.length; j += 2) {
        if (j === 0) C.moveTo(points[j], points[j + 1]);
        else C.lineTo(points[j], points[j + 1]);
      }
      if (width > 0) { C.lineWidth = width; C.strokeStyle = color; C.stroke(); }
      else { C.closePath(); C.fillStyle = color; C.fill(); }
    }
    function fade(a, b, ...colors) {
      const g = C.createLinearGradient(0, a, 0, b);
      colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
      return g;
    }
    function glow(x, y, r, color, end, stretch = 1) {
      C.save();
      C.translate(x, y); C.scale(stretch, 1);
      const g = C.createRadialGradient(0, 0, 0, 0, 0, r);
      g.addColorStop(0, color); g.addColorStop(1, end || color.slice(0, 7) + '00');
      box(-r, -r, r * 2, r * 2, g);
      C.restore();
    }
    function glint(x, y, z, color) {
      path([x, y - z, x + z * .17, y - z * .2, x + z * .7, y, x + z * .17, y + z * .2,
        x, y + z, x - z * .17, y + z * .2, x - z * .7, y, x - z * .17, y - z * .2], color);
    }
    function moon(x, y, r) {
      glow(x, y, 4.3 * r, '#ffd58252');
      glow(x, y, 2.1 * r, '#ffcc7866');
      for (const radius of [1.25, 1.6]) {
        C.beginPath(); C.arc(x, y, r * radius, 0, tau);
        C.strokeStyle = '#ffe0a127'; C.lineWidth = .85; C.stroke();
      }
      ellipse(x, y, r, r, fade(y - r, y + r, '#fffae1', '#fff0b9', '#ffce87'));
      C.save(); C.clip();
      for (let i = 0; i < 62; i++) {
        ellipse(x + rn(-1, 1) * r, y + rn(-1, 1) * r, rn(.015, .33) * r, rn(.01, .07) * r, '#ffde8726');
      }
      C.restore();
    }
    function cloud(x, y, size, color) {
      C.save(); C.translate(x, y); C.scale(size, size);
      C.beginPath(); C.moveTo(-114, 0);
      C.bezierCurveTo(-72, 0, -60, -3, -53, -9);
      C.quadraticCurveTo(-43, -18, -29, -12);
      C.bezierCurveTo(-18, -31, 3, -27, 10, -18);
      C.quadraticCurveTo(18, -12, 37, -14);
      C.bezierCurveTo(62, -16, 69, -4, 107, -6);
      C.lineTo(25, -2); C.lineTo(15, 1); C.closePath();
      C.fillStyle = color; C.fill();
      path([-57, 5, 45, 2, 5, 6], color);
      C.restore();
    }
    function cedar(x, y, ht, shade, shine, detail = 4) {
      const slant = rn(-.045, .045) * ht;
      path([x - .019 * ht, y, x + slant, y - ht, x + .022 * ht, y], shade);
      for (let i = 0; i < detail; i++) {
        const t = i / detail, dx = x + (1 - t) * slant, py = y - ht * (1 - t * .77);
        const z = ht * rn(.82, 1.2) * (.058 + .17 * t);
        const dy = ht * (.22 + t * .091);
        const branch = [dx, py, dx + z * .42, py + dy * .55, dx + z * .3, py + dy * .55,
          dx + z * .76, py + dy * .8, dx + z * .58, py + dy * .77, dx + z, py + dy * .95,
          dx + z * .28, py + dy * .91, dx + z * .07, py + dy, dx - z * .78, py + dy,
          dx - z * .59, py + dy * .94, dx - z, py + dy * .96, dx - z * .61, py + dy * .8,
          dx - z * .75, py + dy * .79, dx - z * .35, py + dy * .53, dx - z * .54, py + dy * .56];
        path(branch, shade);
        if (shine) path([dx, py, dx - z * .54, py + dy * .56, dx - z * .35, py + dy * .53,
          dx - z * .75, py + dy * .79, dx - z * .61, py + dy * .8, dx - z, py + dy * .96,
          dx - z * .42, py + dy * .82, dx - z * .26, py + dy * .66, dx, py + dy * .52], shine);
      }
    }

    function mountain(anchors, color, light, floor, trees) {
      const points = [];
      function split(x1, y1, x2, y2, variance) {
        if (x2 - x1 < 5) { points.push(x1, y1); return; }
        const x = (x1 + x2) * .5, y = (y1 + y2) * .5 + rn(-variance, variance);
        split(x1, y1, x, y, variance * .59); split(x, y, x2, y2, variance * .59);
      }
      for (let i = 0; i < anchors.length - 2; i += 2) {
        split(anchors[i] * W, anchors[i + 1], anchors[i + 2] * W, anchors[i + 3], 16);
      }
      points.push(W, anchors.at(-1));
      path([...points, W, floor, 0, floor], color);
      for (let i = 2; i < points.length; i += 2) {
        const x = points[i], y = points[i + 1];
        if (light && y > points[i - 1]) {
          const dz = rn(30, 130);
          path([points[i - 2], points[i - 1], x, y, x - dz * .36, y + dz], light);
        }
        if (trees && rand() > .31) cedar(x, y + 4, trees * rn(.25, 1.15), color, null, 3);
      }
    }

    function lantern(x, y, z, chain) {
      C.save(); C.translate(x, y); C.scale(z, z);
      path([0, -chain, 0, -21], '#473027', 1.6);
      glow(0, 0, 79, '#ff7c2744');
      path([0, 19, 0, 38, -3, 47, 4, 47, 1, 19], '#d76936');
      ellipse(0, 27, 2.5, 2.5, '#ffc066');
      ellipse(0, 0, 17, 22, fade(-22, 22, '#a83220', '#f26026', '#ffb044', '#da4323'));
      for (const width of [5, 11, 15]) {
        C.beginPath(); C.ellipse(0, 0, width, 21, 0, 0, tau); C.strokeStyle = '#7e2c234d'; C.lineWidth = .75; C.stroke();
      }
      box(-9, -23, 18, 4, '#481e23'); box(-9, 19, 18, 4, '#4c2021');
      box(-8, -20, 16, 1.5, '#ffc86d'); box(-8, 18, 16, 1.5, '#ffb34c');
      glow(0, 0, 17, '#ffe478a3');
      glint(0, 0, 8, '#fff1ad');
      C.restore();
    }
    function roof(x, y, span, ht, color) {
      C.save(); C.translate(x, y); C.scale(span / 100, ht / 45);
      C.beginPath(); C.moveTo(-111, -7);
      C.quadraticCurveTo(-69, -2, -31, -42);
      C.lineTo(-35, -48); C.quadraticCurveTo(0, -41, 35, -48);
      C.lineTo(31, -42); C.quadraticCurveTo(71, -2, 111, -7);
      C.lineTo(99, 4); C.quadraticCurveTo(0, 15, -99, 4); C.closePath();
      C.fillStyle = color; C.fill();
      C.beginPath(); C.moveTo(-111, -8); C.quadraticCurveTo(-69, -2, -31, -43);
      C.lineTo(-35, -49); C.quadraticCurveTo(0, -42, 35, -49);
      C.lineTo(31, -43); C.quadraticCurveTo(71, -2, 111, -8);
      C.strokeStyle = winter ? '#c6dbdf' : '#73939d'; C.lineWidth = winter ? 5 : 2; C.stroke();
      for (let t = -3; t <= 3; t++) {
        path([t * 9, -39, t * 21, 2], '#9fcad522', 1.4);
      }
      path([-96, 5, -40, 10, 41, 10, 100, 5], '#d48749', 1.7);
      C.restore();
    }
    function house(x, y, scale, floors) {
      C.save(); C.translate(x, y); C.scale(scale, scale);
      for (let i = 0; i < floors; i++) {
        const z = 1 - i * .105, dy = -i * 66;
        C.save(); C.translate(0, dy); C.scale(z, 1);
        box(-68, -68, 136, 74, '#121e30');
        box(-62, -56, 124, 58, '#693837');
        const shade = rand() > .5 ? '#ffdd8b' : '#ffac59';
        for (let j = -3; j <= 3; j++) {
          const a = j * 17 - 6;
          box(a, -46, 12, 35, rand() < .22 && !solved ? '#5b3a36' : shade);
          box(a + 5, -46, 1.3, 36, '#9a4d2a'); box(a, -33, 12, 2, '#6f3534');
        }
        for (const side of [-1, 1]) box(59 * side - 2, -66, 5, 70, '#b56537');
        box(-73, -9, 146, 6, '#281d27');
        roof(0, -62, 95, i === floors - 1 ? 52 : 33, '#102339');
        glow(0, -24, 60, '#ff842055', null, 1.65);
        if (i === 0 && scale > .34) {
          lantern(-79, -33, .54, 54); lantern(79, -33, .54, 54);
        }
        C.restore();
      }
      if (floors >= 3) {
        path([0, -floors * 66 - 39, 0, -floors * 66 - 100], ink, 4);
        for (let j = 0; j < 3; j++) ellipse(0, -floors * 66 - 57 - 12 * j, 7 - j, 4, '#d79648');
      }
      C.restore();
    }

    // Sky, moon and irregularly layered ridgelines.
    box(0, 0, W, H, fade(0, 635, top, blue, sunset));
    const mx = W * (mobile ? .8 : card ? .55 : .225) + (index % 6) * (mobile ? -2 : 11);
    const my = mobile ? 116 : card ? 195 : 172;
    for (let j = 0; j < W * .245; j++) {
      const x = rn(0, W), y = rn(0, 429), z = rn(.28, 1.37);
      if (j % 21) ellipse(x, y, z, z, pick(['#f0efcf90', '#ffefb46e', '#ceebfca3']));
      else { glint(x, y, z * 3.8, '#fff3c2d1'); glow(x, y, 8, '#ffde8c38'); }
    }
    moon(mx, my, mobile ? 30 : card ? 73 : 53);
    cloud(mx - 71, my + 30, .68, '#f7ce954a');
    cloud(mx + 74, my + 53, .91, '#f9cd8e55');
    for (let j = 0; j < 17; j++) cloud(rn(0, W), rn(240, 490), rn(.41, 1.45), '#fad6a32b');
    if (!mobile) {
      for (let j = 0; j < 5; j++) {
        const x = mx + 84 + j * 22, y = my - Math.sin(j * 1.2) * 10 - j * 5;
        C.beginPath(); C.moveTo(x - 8, y - 3); C.quadraticCurveTo(x - 3, y - 5, x, y);
        C.quadraticCurveTo(x + 3, y - 5, x + 8, y - 6); C.lineWidth = 1.65; C.strokeStyle = '#112338'; C.stroke();
      }
    }
    const shift = rn(-22, 22);
    mountain([0, 364, .12, 239 + shift, .18, 305, .224, 282, .3, 336, .39, 217 + shift, .48, 373,
      .54, 287, .63, 352, .74, 211, .83, 317, .91, 242, 1, 328],
      fade(200, 595, far, middle), winter ? '#c7e1e94a' : '#d6b0a31f', 800, 0);
    for (let j = 0; j < 21; j++) cloud(rn(0, W), rn(365, 540), rn(.4, 2.4), '#a7dfdc29');
    mountain([0, 241, .082, 317, .16, 357, .27, 467, .4, 377 + shift, .47, 419, .58, 330,
      .63, 392, .71, 463, .78, 380, .85, 433, .95, 309, 1, 291],
      fade(277, 657, middle, near), '#86b8bc16', 802, 19);
    glow(W * .411, 538, 173, '#729bab59', null, 3.5);
    mountain([0, 322, .07, 417, .13, 459, .246, 578, .32, 520 + shift, .44, 622,
      .54, 514, .67, 381, .74, 422, .87, 560, 1, 419],
      fade(340, 675, near, ink), null, 803, 57);
    glow(W * .366, 668, 149, '#56a0ab45', null, 4.5);

    const shore = 753;
    box(0, shore, W, H - shore, fade(shore, H, middle, near, ink));
    for (let j = 0; j < W * .61; j++) {
      const py = rn(754, 895), z = Math.pow((py - 750) / 145, 1.8);
      box(rn(0, W), py, rn(2, 39) * (z + .24), rn(.4, 2), pick(['#83c3c640', '#a2d3d91d', '#03112740']));
    }
    for (let i = 0; i < 26; i++) {
      const x = rn(0, W), y = rn(685, 739);
      const scale = rn(.09, .24);
      house(x, y, scale, rand() > .77 ? 2 : 1);
      for (let j = 0; j < 6; j++) {
        box(x + rn(-9, 9), rn(shore + 2, shore + 25), rn(1, 11), rn(.3, 1.5), '#ffc8806d');
      }
    }
    for (let j = 0; j < W / 9; j++) {
      const h = rn(22, 111);
      cedar(rn(0, W), rn(723, 755), h, near, '#9fc6cc2d');
    }
    path([0, 760, 0, 679, W * .23, 698, W * .36, 733, W * .51, 734, W * .76, 708, W, 671, W, 753], ink);
    const village = mobile ? [
      [.05, .4, 1], [.16, .3, 2], [.83, .29, 1], [.95, .38, 3]
    ] : [
      [.045, .7, 2], [.11, .43, 1], [.145, .32, 2], [.2, .53, 1], [.25, .27, 1],
      [.306, .34, 2], [.366, .48, 3], [.402, .28, 1], [.46, .265, 2],
      [.52, .32, 1], [.67, .48, 2], [.74, .53, 1], [.78, .32, 1], [.81, .63, 3],
      [.88, .38, 2], [.94, .73, 2], [.976, .47, 1]
    ];
    for (const [u, s, floors] of village) {
      const x = u * W, size = s * Math.min(1, W / 1320 + (mobile ? .48 : .07));
      const py = rn(729, 754);
      house(x, py, size, floors);
      for (let j = 0; j < 35; j++) {
        const dy = Math.pow(rand(), 1.5), dx = rn(-32, 32) - 6;
        box(x + dx * s * (1 + dy), 759 + dy * 127 * s,
          rn(1, 36) * s, rn(.5, 2.05), dy < .4 ? '#ffc367a8' : '#d892564b');
      }
      glow(x, 775, 44 * s, '#ff962838', null, .9);
      if (s > .34) cedar(x + 82 * size, 758, rn(97, 202) * size, ink, '#42707a62', 7);
    }
    for (let t = 0; t < 9; t++) {
      const x = W * rn(.17, .62);
      ellipse(x, rn(751, 760), rn(15, 55), rn(1.8, 4.9), ink);
    }
    // A ferryman and his small travelling light.
    if (!mobile) {
      const x = W * (.277 + .007 * (index % 6)), y = 815;
      C.save(); C.translate(x, y); C.scale(.8, .8);
      path([-69, -7, -38, -3, 28, -4, 68, -12, 52, 0, -52, 3], '#050f1d');
      path([-68, -7, -24, -5, 30, -5, 68, -12], '#e59247', 1.6);
      path([-39, -4, -31, -29, -17, -39, 8, -36, 20, -16, 24, -5], '#0d1b2d');
      path([-39, -4, -31, -29, -17, -39, 8, -36, 20, -16], '#788d92', 2.7);
      box(-24, -26, 29, 17, '#df813e'); box(-16, -26, 3, 18, ink); box(-5, -26, 3, 18, ink);
      path([29, -5, 34, -27, 40, -26, 45, -5], ink); ellipse(37, -31, 5, 6, ink);
      path([25, -32, 37, -39, 47, -32], '#ba7d42');
      path([28, -38, 69, 13], '#493727', 2.2);
      path([-50, -4, -50, -44, -37, -44], ink, 2.5);
      lantern(-41, -32, .28, 42);
      glow(-24, -14, 57, '#ff903a57');
      for (let j = 0; j < 24; j++) box(rn(-67, 58), rn(4, 28), rn(2, 31), rn(.6, 2.1), '#040e1b99');
      C.restore();
    }

    function bough(x, y, z, mirror) {
      C.save();
      C.translate(x, y);
      C.scale(z * mirror, z);
      function twig(x, y, length, angle, depth, thick) {
        const nx = x + Math.cos(angle) * length, ny = y + Math.sin(angle) * length;
        path([x, y - thick * .5, nx, ny - thick * .4, nx, ny + thick * .35, x, y + thick * .5], ink);
        if (!depth) {
          for (let i = 0; i < 8; i++) {
            const hx = nx + rn(-28, 22), hy = ny + rn(-12, 24);
            const shade = pick([pine + '96', near, near, ink, ink, accent + 'a9']);
            const a = rn(.08, 2.9);
            ellipse(hx, hy, rn(4, 13), rn(1.4, 4.1), shade, a);
            if (winter) ellipse(hx, hy - 2, 5, 1.4, '#e2effb92');
          }
        } else {
          twig(nx, ny, length * rn(.55, .8), angle + rn(-.63, .29), depth - 1, thick * .67);
          twig(nx, ny, length * rn(.44, .72), angle + rn(.23, 1.05), depth - 1, thick * .48);
        }
      }
      twig(0, 0, 154, -.23, 6, 26);
      C.restore();
    }

    // Foreground slopes, reeds, lanterns and the branching canopy.
    path([0, H, 0, 666, .055 * W, 723, .081 * W, 775, .137 * W, 797, .16 * W, 873, .47 * W, H], ink);
    path([W, H, .51 * W, H, .64 * W, 863, .80 * W, 829, .874 * W, 807, .93 * W, 766, W, 666], ink);
    for (let i = 0; i < 25; i++) {
      const x = W * rn(-.02, .117);
      cedar(x, 791 + 303 * x / W, (1.53 - x / W * 7) * rn(101, 290), ink, pine + '55', 7);
      cedar(W - x, 792 + 303 * x / W, (1.5 - x / W * 8) * rn(106, 340), ink, pine + '44', 8);
    }
    for (let i = 0; i < W * .38; i++) {
      const x = rn(0, W), y = H - Math.cos(x / W * tau) * 41 - rn(-18, 22);
      const dx = rn(-31, 32), dy = rn(9, 67);
      const shade = pick([near, ink, '#041321', pine + '80', pine + '44']);
      path([x - 4, y + 26, x, y - dy * .34, x + dx, y - dy, x + 5, y - dy * .38, x + 8, y + 27], shade);
    }
    if (!mobile) {
      bough(-115, 149, .78, 1);
      bough(W + 126, 167, 1.04, -1);
      for (const [x, y, size] of [[W - 64, 306, 1.78], [W - 159, 214, 1.06], [W - 113, 267, .65]]) {
        lantern(x, y, size, (y - 118) / size);
      }
      roof(0, 655, 133, 63, '#07172a');
      lantern(97, 733, 1.58, 48);
      lantern(43, 708, .96, 54);
    } else {
      bough(-140, 93, .54, 1);
      bough(W + 133, 131, .48, -1);
      lantern(W - 19, 187, .73, 93);
    }
    for (let i = 0; i < W * .061; i++) {
      const x = rn(0, W), y = rn(520, 898), size = rn(.5, 2.1);
      glow(x, y, size * 6, '#ffb32745'); ellipse(x, y, size, size, '#ffda78c9');
    }
    if (winter) {
      for (let i = 0; i < W * .45; i++) {
        const s = rn(.43, 2.13);
        ellipse(rn(0, W), rn(0, H), s, s, '#d9ebff91');
      }
    }
    if (!card) {
      // Leave a quiet area of deep blue behind the live title, not a rectangular panel.
      if (!mobile) {
        glow(W * .237, 458, 293, '#031324f5', null, W / 780);
        glow(W * .232, 429, 219, '#06182aae', null, W / 925);
      } else {
        box(0, 0, W, 460, fade(0, 460, '#00142444', '#031320b5', '#09192a64'));
      }
      box(0, 0, W, 121, fade(0, 121, '#020f2196', '#030f2000'));
    }
    C.restore();

    // A repeating grain plate keeps gradients smooth without expensive per-frame work.
    const plate = document.createElement('canvas');
    plate.width = plate.height = 172;
    const p = plate.getContext('2d');
    const dots = p.createImageData(172, 172);
    for (let i = 0; i < dots.data.length; i += 4) {
      dots.data[i + 3] = rand() * 14;
      if (rand() > .5) dots.data[i] = dots.data[i + 1] = dots.data[i + 2] = 255;
    }
    p.putImageData(dots, 0, 0);
    C.fillStyle = C.createPattern(plate, 'repeat');
    C.fillRect(0, 0, w, h);
  }

  function postcard(index, lang, g, b) {
    const level = root.Book.levels[index];
    const card = document.createElement('canvas');
    card.width = 1800; card.height = 1200;
    const c = card.getContext('2d');
    paint(c, 1800, 1000, index, true, true);
    const serif = 'Georgia, "Songti SC", SimSun, serif';
    const ink = '#162537', brass = '#ba653d';
    c.fillStyle = '#f7eccf'; c.fillRect(0, 1000, 1800, 200);
    c.lineWidth = 40; c.strokeStyle = '#f7eccf'; c.strokeRect(0, 0, 1800, 1200);
    c.fillStyle = ink; c.font = 'bold 54px ' + serif;
    c.fillText(level.name[lang], 63, 1089, 640);
    c.fillStyle = '#77533c'; c.font = '31px ' + serif;
    c.fillText(level.verse[lang], 64, 1150, 1150);
    c.textAlign = 'right'; c.fillStyle = brass; c.font = 'bold 34px ' + serif;
    c.fillText('LanternLoop', 1502, 1086);
    c.fillStyle = ink; c.font = '28px ' + serif;
    c.fillText(root.Book.chapters[Math.floor(index / 6)][lang] + '   /   ' + String(index + 1).padStart(2, '0'), 1502, 1136);
    // A route-specific seal in cinnabar. It reproduces exactly the solved edges.
    c.save(); c.translate(1644, 1093);
    c.rotate(-.055); c.lineWidth = 4; c.strokeStyle = brass;
    c.strokeRect(-75, -75, 150, 150);
    c.lineWidth = 1.5; c.strokeRect(-69, -69, 138, 138);
    c.lineWidth = 5; c.lineCap = 'round';
    const px = v => v * 108 / g.n - 54;
    for (const edge of g.edges) {
      if (b[edge.id] !== 1) continue;
      c.beginPath(); c.moveTo(px(edge.c), px(edge.r));
      c.lineTo(px(edge.c + Number(!edge.vertical)), px(edge.r + Number(edge.vertical)));
      c.stroke();
    }
    c.restore();
    return card;
  }
  root.Night = { paint, postcard };
})(globalThis);
