# 项目长期约定

- 项目：GameX《监考模拟器》，中文桌面浏览器单机观察游戏。
- 技术栈：TypeScript、Canvas 2D、原生 DOM、Vite；无远程素材或推理服务依赖。
- 沟通、文档和新增注释使用中文。需求记录入口为 `.agentdocs/index.md`。
- `src/engine/` 负责种子随机、调度、世界状态、固定步长、举报及复盘；不依赖 DOM。
- `src/render/` 负责共享场景几何、绘制与按绘制顺序拾取；隐藏事件状态不得改变正常悬停。
- `src/ui/` 与 `src/main.ts` 负责界面及输入；`src/storage.ts` 管理本地成绩。
- `npm run dev` 启动，`npm run build` 类型检查与生产构建，`npm test` 运行核心约束测试。
- 计分时钟为整数固定步长；有效区间为开始包含、结束不包含。计分事件安排与装饰行为随机流独立。
- 复盘必须从实际种子和输入日志重建，禁止修改原局；正式界面不泄露目标或倒计时。
- 参数与规则版本集中在 `src/engine/config.ts`。规则变更须更新版本，避免混排成绩。
- 实际代码变更须维护对应需求 README 和阶段记录，不在本文件堆积阶段进度。
- 本分支 `codex/photo` 冻结会话-54 的照片版 `motion-4` / rule `1.0.0`。插画版 `codex/illustrated`、3D 版 `codex/realistic` 和主分支选择页分别维护；不得混入 3D 渲染改动。
- 本版本从 `codex/photo` 发布到主仓库 Pages 的 `/photo/`。运行文件更新时，`.github/workflows/branch-pages.yml` 调用 main 发布流程构建当前版本。Vite 使用相对资源路径。
- 三个试玩目录在同一域名，照片版只使用 `gamex-proctor-photo-v1` 存档；不得自动读取或迁移其他版本的存档。原照片版历史仍由 3D 站的兼容复盘保留。
- `.npmrc` 和锁文件使用公开 npm 源，避免把本机内网镜像写入外部构建所需的下载地址。
- 当前画面为本地照片质感素材与 Canvas 动作组合；素材位于 `public/assets/photo-3/`，来源及提示词同目录保存。运行时不调用 AI；图片解码完成后才允许开局，拾取共用实际透明轮廓与分层遮挡。
- 视觉条件由 `visualVersion` 隔离成绩，不纳入计分事件随机流；经典版及 V2 记录分别使用冻结的 `legacy-geometry.ts`、`monitor-geometry.ts` 复盘。素材裁剪与掩码由可选离线脚本生成，不应手改生成数据。
- 连贯动作由 `candidate-motion.ts` 按种子、tick 和只读举报记录重建；`photo-mesh.ts` 共用正反映射，`mesh-renderer.ts` 批量生成 GPU 图集并提供 Canvas 降级。V3 使用 `photo-geometry.ts` 冻结复盘；不要为新画面修改旧版共享的正常行为和迁移。
