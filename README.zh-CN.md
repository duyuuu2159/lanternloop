> **维护地址已变更。** [查看新版源码和文档](https://github.com/duyuuu2159/duyu-offline/blob/main/apps/lanternloop/README.zh-CN.md) · 本仓库保留原有版本与提交记录。

# LanternLoop · 山村灯路

[English](README.md) · [验解原理](docs/puzzles.md) · [通关明信片样例](docs/lanternloop-01-zh.png)

沿着山村的虚线画一条闭合的小路。边数对上了，窗户就会亮。第一关的渡船停在河面上；走到最后一关，雪已落满屋檐。

**离线开玩：** 下载或克隆整个项目，解压后双击 [index.html](index.html)，保留同级 `src` 文件夹即可。无需服务端、登录、安装依赖或联网。也可以[打包成一个 HTML 文件](#打包成一个-html-文件)分享。

![中文桌面版：月光下的初灯渡，正在画线的四乘四棋盘](docs/desktop-zh.png)

## 玩法

- 沿虚线画路。房屋上的 **2** 表示它周围恰好要有两条边；**0** 的四边都不能画。树木不限边数。
- 所有画出的线必须组成**一个非空闭环**，不能分岔、交叉、留有断头，也不能分成多个环。亮灯只代表本地计数吻合，不保证整条路正确。
- 点击或轻触边线，重复操作即可擦除。拖动画出连续几条边，一次即可撤销整笔。右键或选择「标记」可以打叉，排除不需要的边。标记不是通关要求。
- 「提示」先高亮一步并说明原因。可以按「采纳」、点高亮边，或取消提示。局部冲突会显示为红色房屋或红点。
- 点击章节名打开[村落地图](docs/map-zh.png)，自由选择 24 个原创关卡。前两关预置了可编辑的起始路线；四季棋盘从 4×4 渐进到 7×7。
- 通关后选择「明信片 → 保存 PNG」。每张 1800 × 1200 的夜景都配有一首短句，右下角的朱印就是刚刚走过的那条路。

<img src="docs/phone-zh.png" alt="中文触屏布局：初灯渡" width="300"> <img src="docs/phone-en.png" alt="英文触屏布局：归灯" width="300">

### 键盘

| 操作 | 按键 |
| --- | --- |
| 进入或离开棋盘 | Tab / Shift+Tab |
| 平移到相邻同向边 | 方向键 |
| 旋转、选择横边或竖边 | R / H / V |
| 画线或擦除 | 空格 / Enter |
| 添加或移除叉号 | X |
| 清除这条边 | Delete / Backspace |
| 撤销或重做 | Ctrl 或 ⌘ + Z / Ctrl 或 ⌘ + Shift + Z |
| 关闭弹窗或取消提示 | Escape |

顶栏可切换简体中文 / English、音效和低动态模式。初始动画设置遵循系统的减少动态效果偏好。键盘移动时，棋盘会为辅助技术提供当前边的位置、状态及相邻格的计数。

### 进度与隐私

进度及偏好仅写入本浏览器 localStorage 的 `lanternloop.v1` 项，没有账号、分析脚本或云端。不同浏览器、文件路径和隐私设置下，直接打开本地文件时的存储策略会有差异。存储不可用时，地图会显示说明，仍可在当前页面内游戏。每关保留最近 200 步撤销记录，刷新仅恢复棋盘，不恢复撤销栈。重玩不清除通关徽记；清除浏览器站点数据会重置进度。

在「村落地图 → 分享进度码」复制以 `LL1:` 开头的本机备份。它只包含 24 张经过校验的棋盘状态，不含语言、设备信息或账号，始终不联网。

粘贴另一份进度码后，点「预览差异」或按回车，先核对要替换的关卡编号和已解出的关数。只有点「确认替换棋盘」才会应用，包括你正在玩的这一关。仅被替换的关卡清空撤销历史；本机通关徽记、语言和音效不会丢失。修改输入、取消或关闭窗口均不会写入新进度。

## 打包成一个 HTML 文件

使用 Node.js 20 或更新版本，不需要安装项目依赖：

```sh
node tools/inline.cjs lanternloop.html
```

输出包含脚本、样式和 MIT 许可证。必须传入**尚不存在**的 `.html` 路径；默认输出到当前目录的 `lanternloop.html`。工具不会覆盖旧文件。

## 开发与验证

```sh
npm test             # 棋盘规则、手势、存档、独立验解和打包
npm run verify       # 逐关验证答案正确性及题面唯一性
npm run portable     # 输出路径必须尚不存在
```

游戏沿边遍历图结构判断闭环。独立求解器只读题面，按格子内外着色进行搜索，不导入游戏引擎。测试对 2×2 的 625 种题面逐一交叉验证。详见[关卡格式与证明](docs/puzzles.md)。

### 可选浏览器实测

在项目以外的 QA 目录安装 `playwright-core`，指定已安装的 Chromium 或 Edge。PowerShell 例子：

```powershell
npm.cmd install --prefix ..\loop-qa --no-save playwright-core
$env:NODE_PATH = (Resolve-Path ..\loop-qa\node_modules)
$env:BROWSER_EXE = 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
$env:STUDIO_PATH = 'lanternloop.html'
$env:QA_OUT = 'dist\qa'
$env:FULL_TOUR = '1'
node tests/browser.cjs
```

`STUDIO_PATH` 默认使用本项目的 `index.html`。`QA_OUT` 可省略；设置后会写入真实浏览器截图与实际下载的 PNG，建议使用独立的临时目录。`FULL_TOUR=1` 会按独立求解器算出的路线，通过鼠标逐关点击通关全部 24 关。默认测试包括中英双语各 31 种宽度、横屏和平板、键盘、拖动、撤销重做、帮助与提示、存储恢复与禁用、首尾关鼠标和触屏通关、PNG 文件头和尺寸、零 HTTP(S) 请求。触屏为真实浏览器中的触控模拟，不代表实体手机全平台认证。

## 源码导览

| 文件 | 职责 |
| --- | --- |
| `src/engine.js` | 独立于界面的判题、历史、边导航与提示 |
| `src/levels.js` | 题面、设计答案、起始线段、双语地名与短句 |
| `src/player.js` | 连续笔画插值与本地存档恢复 |
| `src/board.js` | SVG 房屋、树木、线条与交互坐标 |
| `src/landscape.js` | Canvas 绘制山林、村落、渡船、雪景与明信片 |
| `src/app.js`、`src/style.css` | 双语界面、控制、声音、弹窗与响应式布局 |
| `tools/solver.cjs` | 独立的格子着色求解器，不打入单文件游戏 |

项目使用常见的单环逻辑规则；关卡、插画、短句与音效均为本项目原创，未使用其他游戏的关卡或素材。

[MIT 许可证](LICENSE) · LanternLoop contributors
