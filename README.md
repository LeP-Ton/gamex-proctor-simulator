# GameX · 监考模拟器 · 插画首版

当前版本分支：`codex/illustrated`。代码基线为首版交付 `be6f57f`，沿用外部 Pages 适配后的 `6e3af47`；游戏引擎、界面、插画和操作保留首版，使用独立存档键。

[选择其他版本](https://lep-ton.github.io/gamex-proctor-simulator/) · [三版本发布记录](https://github.com/LeP-Ton/gamex-proctor-simulator/blob/main/.agentdocs/workflow/REQ-20261116130906-双版本分支发布/README.md)。

在「考场视频巡查系统」中同时观察六路画面，发现明确违规后直接点击人物或物品。单局固定六分钟，挑战同种子下的最高成绩。

## GitHub Pages 发布

[插画首版试玩](https://lep-ton.github.io/gamex-proctor-simulator/illustrated/) · [版本选择](https://lep-ton.github.io/gamex-proctor-simulator/)

本分支 `codex/illustrated` 的运行文件更新时，GitHub Actions 以固定提交测试、构建并更新本仓库 `/illustrated/`。其余版本的构建文件会在同一 Pages 快照中保留。当前源码提交和源树见[版本来源](https://lep-ton.github.io/gamex-proctor-simulator/illustrated/deployment.json)，全局验收见[发布记录](https://github.com/LeP-Ton/gamex-proctor-simulator/blob/main/.agentdocs/workflow/REQ-20261116130906-双版本分支发布/README.md)。

## 本地启动

需要 Node.js 20.19+（本次使用 20.20.x）。

```sh
cd proctor-simulator
npm ci
npm run dev
```

打开终端输出的本地地址，点击「开始巡查」。首次建议选择「新手教学」。在项目目录内执行命令时，无须再次 `cd`。

```sh
npm run build       # 类型检查并生成 dist/
npm run preview     # 预览生产构建
npm test            # 引擎、可见性、拾取、计分、调度与复盘测试
npm run test:stress # 三档难度共 15,000 组种子压力检查
npm run test:browser   # 生产构建 + 浏览器全流程及两种尺寸验收
npm run test:realtime  # 不快进的真实六分钟正式考试
```

浏览器测试优先使用本机 Google Chrome 的独立临时配置；没有安装 Chrome 时，先执行 `npx playwright install chromium`。也可以通过 `PROCTOR_BROWSER_PATH` 指定测试浏览器路径。测试会自行启动并关闭本地生产预览，截图和 JSON 报告写入 `artifacts/`。

## 操作与规则

- 左键直接点击人物身体或可见违规物品举报；空白点击也算误报。
- 点击机位右上角或按 `1`—`6` 放大。其他五路保留可点击缩略图；`Esc` 返回六屏。
- `空格` 或「暂停」遮住所有画面并停止模拟；切出标签页、窗口失焦或长时间运行中断也会安全暂停，需主动继续。
- 明确违规包括：亮屏电子设备、黄色夹带折页、明显探身窥卷并抄写、传递黄色材料、公共洗手区查看或交换黄色材料。
- 正常书写、思考、看钟、伸展、捡笔、整理文具、普通转头、归还蓝色笔、离场、洗手和等候均允许。准备阶段不能举报。
- 正确 +100，误报 −150，漏查 −100。第 5 次连续正确起 ×1.2，第 10 次起 ×1.5；倍率只作用于正确得分。
- 成功立即结束该事件，提供 0.5 秒重复输入保护；误报仅使当前机位冷却 1 秒。

默认三档难度：入门 30 件、6—8 秒、最多 1 件并发；常规 48 件、4—6 秒、最多 2 件并发；高压 66 件、3—5 秒、最多 3 件并发。六屏桌面是主要观察条件；小于 1000px 的布局单独标记为窄屏练习。

结算展示成绩指标和按时间排列的已抓到、漏查、误报记录。点击记录可以播放、拖动真实片段；复盘为只读。可使用同种子重赛或生成新种子。

## 工程结构

```text
src/
├── engine/
│   ├── config.ts       # 平衡参数、动作模板、规则版本及难度
│   ├── random.ts       # 种子随机数与稳定哈希
│   ├── schedule.ts     # 固定事件时间表、参与者预约、公共区行程与约束校验
│   ├── world.ts        # 普通行为、人物唯一位置与当前可见动作
│   ├── game.ts         # 20Hz 固定步长、计分、输入日志与只读重放
│   ├── tutorial.ts     # 2→4→6 路渐进教学
│   └── types.ts        # 世界、事件、成绩及记录结构
├── render/
│   ├── geometry.ts    # 统一绘制列表、遮挡、拾取和坐标变换
│   └── canvas.ts      # Canvas 绘制、等比例缩放与局部反馈
├── ui/                # 图标与反馈音
├── main.ts            # 界面、输入、暂停、教学、设置及复盘播放器
├── storage.ts         # 本地设置、同条件最佳及最近十局
└── style.css
tests/                 # 引擎测试与生产包浏览器验收脚本
```

引擎使用整数 tick（每秒 20 次），渲染约 30fps，避免不同画面各自计时。所有计分事件在开局时生成，提前抓到不会增加后续事件。动作有效区间为 `[start, end)`。计分、正常行为及普通来访使用独立随机来源，观察、悬停、放大和重放不消耗计分随机数。

绘制与拾取使用同一批几何对象，逆绘制顺序拾取；桌面、人物和前景可真实遮挡。画面等比例缩放，输入使用同一变换，兼容设备像素比（DPR）。成功后旧物品轮廓只用于短暂忽略重复输入，不会成为新的得分目标。

复盘从本局保存的事件计划和实际输入日志重建整个世界，而非播放通用示意动画。本地成绩按种子、难度、时长、规则版本、布局和辅助标记隔离。隐私模式或存储配额不可用时，游戏继续运行，记录退回内存保存。

## 开发调试

显式访问 `/?debug=1` 会显示辅助调试标记及时间定位、固定动作变体、模拟冻结工具。此模式的成绩与正式成绩隔离。正式入口默认不显示目标、倒计时、嫌疑度或机位报警。开发服务器和显式辅助模式提供 `window.__proctor`，用于可重复验收；普通生产入口不提供该接口。

## 验证与边界

实际结果见 [TESTING.md](TESTING.md)。已知边界：桌面单机、原创程序绘制、浏览器本地存储；没有服务器排行榜、跨设备同步、视频导出或完整无视觉辅助操作。后续计划见 [TODO.md](TODO.md)。

需求与实现记录入口：[REQ-20261113124409](.agentdocs/workflow/REQ-20261113124409-监考模拟器/README.md)。
