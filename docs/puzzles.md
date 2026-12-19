# Inside the loop · 单环验解

## The printed puzzle / 题面

A square has one clue character per cell: `0`, `1`, `2`, `3` or `.` for unconstrained trees. Slashes separate rows. The optional starter path is editable and **not** part of the puzzle. Example: `22/22` has a single route around the outer perimeter. Its filled area is `##/##`.

每格一个字符：`0` 至 `3` 表示目标边数，`.` 表示树木，行之间用斜杠分隔。起始线条可改，**不参与**唯一解判定。例如 `22/22` 的唯一解是外圈，对应的内部区域为 `##/##`。

## In-game judge / 游戏内判题

An `n` by `n` board has `(n+1)²` dots and `2n(n+1)` possible edges. Number horizontal edges in row-major order, then vertical edges, from zero. An edge is empty (0), a path (1) or a cross (2). The judge inspects only paths when scoring. It counts paths around numbered cells and visits connected components in the used-edge graph. It accepts exactly when:

1. Every printed number matches.
2. Each dot has degree zero or two.
3. There is exactly one nonempty connected component.

A finite connected simple graph with all used degrees two is a cycle. Square grid edges can intersect only at a shared endpoint. Thus those checks exclude empty boards, stray paths, crossings, forks, pinched loops and separate loops. Crosses also participate in early warnings: a blocked endpoint or a clue with too few remaining sides is a local conflict. Absence of a warning is not a proof of solvability.

棋盘有 `(n+1)²` 个点和 `2n(n+1)` 条候选边。横边按行优先从零编号，之后再给竖边编号。边状态为 0 空、1 路、2 叉。通关只统计路：所有数字吻合；每个点的度为 0 或 2；恰有一个含边的连通分量。有限连通图中所有使用的点度为 2，必然是环。格边只可能在端点相交，因此空盘、岔路、断头、自交与多环均不会通过。叉号会触发局部冲突检查；没有冲突不等于一定可解。

## Independent verifier / 独立验解

`tools/solver.cjs` takes only a clue string. It never imports the game, reads its edge graph or uses its witnesses. Instead, search over cell colors: inside the village or outside. Treat the entire infinite exterior as outside.

- A side belongs to the route iff its two incident colors differ. Each number is the count of unequal neighbors, including the exterior. Precompute valid binary patterns for every clue and forbid a checkerboard in each 2×2 block. A checkerboard would alternate colors four times around a vertex, corresponding to a crossing.
- Filter each local table against known values. Fix bits shared by every surviving pattern and repeat until stable. Empty tables prune the search.
- Test whether all currently assigned inside cells can still connect through inside or unknown cells. Similarly, all assigned outside cells must be reachable from the border. These are necessary conditions, not a guess at the final coloring.
- Branch on an undecided cell, preferring highly constrained locations. Try both colors. Keep the first two solutions at most when testing uniqueness; one result only counts after exhaustive search of the remaining branches.

At a full assignment, color changes around any vertex have even parity. With the forbidden checkerboard, the number is zero or two. The inside must be nonempty and connected; the outside must be connected to the exterior. Separate cycles would imply disconnected inside components or an enclosed outside hole. Conversely, any simple route partitions cells into a connected inside and an exterior-connected outside without a checkerboard. The fixed exterior removes any color-swap symmetry. Each solution is counted once, independent of direction or starting edge.

`tools/solver.cjs` 仅读数字串，既不导入游戏引擎，也不读取设计答案。格子分为环内与环外两色；整个无限外部固定为外色。异色交界即路线，所以每个数字是四邻中异色的数量。枚举局部可行图案，禁止 2×2 交错着色（中点会形成四岔）。逐次过滤不可能图案，固定所有剩余图案一致的格子。允许未定格作为通道，检查已定内格能否相连、外格能否连到边界。若不能，立即回溯。选择约束较多的未定格，穷举两种颜色。发现两个解即可判定非唯一；若只发现一个解，则必须搜索完其余可能性才能确认唯一。

完整着色时，每个顶点四周的颜色变化次数为偶数；排除交错图案后只剩 0 或 2。内部非空且连通，外部都可达边界，故不会有多个独立内区或被包围的外部空洞。反过来，每条简单闭环也唯一对应一种这样的着色。固定外色消除了内外交换的对称性；顺逆时针或起点不同不会重复计数。

## Editing a village / 修改关卡

1. Sketch a square `shape` of `#` (inside) and `.` (outside). Avoid holes or diagonal contacts.
2. Derive side counts from the boundary, replace selected counts with dots, and use `solve(spec)` to make sure the remaining clues still force the shape. The solver's default cap is two; a cap of one can only establish existence.
3. Replace an entry in `src/levels.js`. Add matching names and verses in English and Chinese. If including `start`, use edge IDs on the route. The chapter layout expects six entries per chapter, 4×4 through 7×7.
4. Run `npm run verify` and `npm test`. Tests independently check every published board, preview/apply hints until completion, compare all 625 possible 2×2 clue patterns with exhaustive edge enumeration and compare all 512 3×3 cell colorings with the edge judge.

先在 `shape` 中用 `#` 画内部、`.` 画外部，避免洞或仅对角相接。按异色邻边数写题面，逐步把数字换成点，确保 `solve(spec)` 返回唯一设计答案。默认搜索上限是两个解，限制为一个只能证明存在。替换 `src/levels.js` 的一个关卡，填写双语地名和短句；如需预置线段，请用解中的边编号。当前界面按每章六关、4×4 至 7×7 编排。运行 `npm run verify` 和 `npm test` 逐关验证，并交叉比对所有 625 种 2×2 题面与 512 种 3×3 着色。

Hints first flag a path or cross contradicted by the verified solution. They prefer local count, corner, vertex and premature-loop deductions; when none applies, the UI explicitly labels a move taken from the stored witness. Hints are optional and never consulted by the victory check.

提示优先指出与已验证唯一解冲突的线或叉，再尝试局部边数、角落、端点和提前成环等推理；都不适用时，会明确告知这一步来自唯一解。提示可选，通关判定从不使用设计答案。
