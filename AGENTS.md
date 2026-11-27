# 项目长期约定

- 项目：GameX《监考模拟器》，中文桌面浏览器单机观察游戏。沟通、文档和新增注释使用中文，需求入口为 `.agentdocs/index.md`。
- 权威源码仓库为 `LeP-Ton/gamex-proctor-simulator`。`codex/illustrated` 维护插画首版，`codex/photo` 保留会话54的照片版，`codex/realistic` 维护会话88起的3D版；日常3D开发默认后者，修改前检查分支和已有差异。
- `main` 管版本选择页和发布编排。主仓库的一个 GitHub Pages 提供 `/illustrated/`、`/photo/`、`/realistic/` 三个试玩目录。
- 三个版本分支的 `.github/workflows/branch-pages.yml` 调用 main 的公共发布工作流。每次运行固定源提交，仅测试构建触发的版本，沿用 `gh-pages` 产物分支中的其余目录。工作流串行提交完整快照并部署。可在 main 的 Actions 手选发布目标或初始化三版。
- `npm run test:pages` 验证入口及路径，`npm run build:pages -- --output <目录>` 预览选择页文件。`scripts/assemble-pages.mjs` 组装完整产物，各版本在独立目录中用锁文件安装依赖。
- `manifest.json` 映射版本源分支与地址，各版本 `deployment.json` 记录已构建的完整源提交和源树。`gh-pages` 保存生成文件，供后续单版本更新复用。
- 原入口 `?v=motion-4` 路由照片版，其余 `?v=...` 或 `?debug=...` 路由 3D 版，保留查询和片段。
- 试玩地址共用 `lep-ton.github.io` 的本地存储。插画保存键 `gamex-proctor-illustrated-v1`，照片保存键 `gamex-proctor-photo-v1`，3D保留 `gamex-proctor-v1`，不能混写或让旧界面解析新版局。
- 游戏共用 TypeScript、原生 DOM、Vite；`src/engine/` 管固定步长、调度、计分和复盘，`src/render/` 管实际绘制拾取，`src/main.ts` 管界面输入，`src/storage.ts` 管本地成绩。游戏命令在对应版本分支执行。
- 计分使用整数固定步长，事件区间开始包含、结束不包含；复盘按保存计划和真实输入重建，禁止修改原局。规则、视觉、布局、辅助条件分别隔离成绩，旧播放器应冻结保留。
- 实际代码变更须维护所属需求 README 和阶段记录；构建、自动化、人工视觉与用户体验验收分别记录。
- `.npmrc` 和锁文件使用公开 npm 地址。GitHub 远程名为 `github`，与原 Sites 私有源仓库分离，不扩大原 Sites 访问范围。
