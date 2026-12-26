> **Development has moved.** [Open the maintained project](https://github.com/duyuuu2159/duyu-offline/tree/main/apps/lanternloop). This repository preserves the original versions and history.

# LanternLoop

[简体中文](README.zh-CN.md) · [How the solver works](docs/puzzles.md) · [Example postcard](docs/lanternloop-01-zh.png)

Draw one unbroken path through a mountain village. Windows glow as the lines fall into place. A small ferry waits below the first puzzle; by the last, snow has settled on the roofs.

**Play offline:** download or clone the repository, extract it and open [index.html](index.html) in a modern browser. Keep the `src` folder next to it. No server, sign-in, install, runtime packages, external fonts or network requests. For a single shareable HTML file, see [Portable build](#portable-build).

![First Light on desktop: a partially lit four-by-four board and a moonlit river](docs/desktop-en.png)

## Playing

- Draw along the dotted grid. A house marked **2** needs exactly two of its four sides drawn. **0** needs none. Trees have no number.
- All drawn edges must form **one nonempty loop**. No forks, crossings, loose ends or second loops. A lit house means the local count matches; it doesn't guarantee a correct route.
- Tap or click again to erase. Drag to paint a connected stroke in one undoable move. Right-click or choose **Mark** to rule out a side with a cross. Crosses are optional.
- **Hint** previews one move with a reason. Choose **Apply**, tap the highlighted edge, or dismiss it. A red house or dot indicates a local conflict.
- Open the chapter button to visit any of 24 original puzzles. The first two include editable starter paths. Boards grow from 4×4 to 7×7 across four seasons.
- After a win, choose **Postcard → Save PNG**. Each 1800 × 1200 scene carries a verse and a red stamp traced from the finished loop.

<img src="docs/phone-en.png" alt="The final snow village on a narrow touch viewport" width="300"> <img src="docs/phone-zh.png" alt="The first village with Chinese text on a narrow touch viewport" width="300">

### Keyboard

| Action | Keys |
| --- | --- |
| Focus or leave the board | Tab / Shift+Tab |
| Move one horizontal or vertical edge | Arrows |
| Rotate or choose orientation | R / H / V |
| Draw or erase a path | Space / Enter |
| Mark or unmark | X |
| Clear an edge | Delete / Backspace |
| Undo / redo | Ctrl or ⌘ + Z / Ctrl or ⌘ + Shift + Z |
| Close a dialog or dismiss a hint | Escape |

The header switches English / 简体中文, optional synthesized chimes and reduced motion. Browser motion preferences set the initial animation state. The board announces the focused edge and neighboring counts for keyboard traversal.

### Local data

The game stores progress and options under `lanternloop.v1` in localStorage. No analytics, identifiers or server. Clearing browser data resets it. File URL storage varies by browser, file path and privacy settings. If writing is unavailable the map says so, and the game stays playable in memory. The undo stack holds the last 200 moves **per village** during this page session; reopening the page restores boards, not the undo stack. Restarting a village never erases its completion badge.

In **Village map → Share progress code**, copy your local `LL1:` code before pasting a backup. The code only contains 24 validated board states. **Preview** lists the changed villages and solved count before you confirm **Replace boards**. Only changed boards lose their undo history. Local completion badges, language and sound settings stay. No data leaves the browser.

## Portable build

Node.js 20 or newer, with no package installation:

```sh
node tools/inline.cjs lanternloop.html
```

The HTML includes all scripts, styles and the MIT license. Use a **new** `.html` filename; the builder refuses to overwrite anything. The output defaults to `lanternloop.html` in the current folder.

## Development and checks

```sh
npm test             # node:test: rules, gestures, restoration, independent search, build
npm run verify       # check every puzzle independently of its supplied solution
npm run portable     # output file must not already exist
```

The browser uses a graph of edges and vertices. The verifier uses binary cell coloring and connectivity, without importing the game engine. An exhaustive 2×2 cross-check covers all 625 clue patterns. [Puzzle notes](docs/puzzles.md) explain the representation, proof and how to author another route.

### Optional browser QA

Use a separate QA installation of `playwright-core` and Chromium or Edge. For example on a POSIX shell:

```sh
npm install --prefix ../loop-qa --no-save playwright-core
NODE_PATH=../loop-qa/node_modules BROWSER_EXE=/path/to/chromium \
  STUDIO_PATH=lanternloop.html QA_OUT=dist/qa node tests/browser.cjs
```

`STUDIO_PATH` defaults to the repository's `index.html`. `QA_OUT` is optional; when set it receives screenshots and the actual downloaded PNGs. Use a disposable output directory. Set `FULL_TOUR=1` to solve **all 24 boards by pointer clicks**, using independently reconstructed solutions. The default suite covers both languages at 31 widths, landscape and tablet layouts, keyboard, drag, undo/redo, help, hints, storage denied and restored, first and last wins with both mouse and emulated touch, PNG headers/dimensions and zero HTTP(S) requests. Tests exercise a real browser; touch emulation is not a physical-device certification.

## Source map

| File | Responsibility |
| --- | --- |
| `src/engine.js` | Pure judge, history, edge navigation and hint logic |
| `src/levels.js` | Clues, authored witnesses, starter edges, names and original verses |
| `src/player.js` | Stroke interpolation and local state restoration |
| `src/board.js` | SVG cabins, firs, linework and interaction coordinates |
| `src/landscape.js` | Deterministic Canvas mountain layers, village, ferry, snow and postcard |
| `src/app.js`, `src/style.css` | Controls, localization, audio, dialogs and responsive layout |
| `tools/solver.cjs` | Independent cell-coloring search, not shipped in the portable game |

All illustration, stages, copy and sounds are created in this project. The game uses familiar single-loop logic, not levels or assets from another title.

[MIT](LICENSE) · LanternLoop contributors
