# GameX · 监考模拟器

在六路考场画面中观察人物和物品，发现明确违规后直接点击举报。支持教学、固定六分钟考试、三档难度、种子重赛、本地记录与真实事件复盘。

插画、照片、3D 三个版本在同一个 GitHub 仓库中按分支维护。三个试玩目录共用主仓库的 [Pages 选择页](https://lep-ton.github.io/gamex-proctor-simulator/)。

| 版本 | 源码分支 | Pages 试玩 |
| --- | --- | --- |
| 插画首版 | [codex/illustrated](https://github.com/LeP-Ton/gamex-proctor-simulator/tree/codex/illustrated) | [打开插画版](https://lep-ton.github.io/gamex-proctor-simulator/illustrated/) |
| 照片版 · 会话-54 | [codex/photo](https://github.com/LeP-Ton/gamex-proctor-simulator/tree/codex/photo) | [打开照片版](https://lep-ton.github.io/gamex-proctor-simulator/photo/) |
| 3D 版 · 会话-88 | [codex/realistic](https://github.com/LeP-Ton/gamex-proctor-simulator/tree/codex/realistic) | [打开 3D 版](https://lep-ton.github.io/gamex-proctor-simulator/realistic/) |

根地址的旧书签 `?v=motion-4` 指向照片版，其他 `?v=...` 和 `?debug=...` 指向 3D 版，查询参数和片段会保留。三个版本沿用各自的本地存档键，既有设置和成绩随浏览器保留。

各目录的 `deployment.json` 提供源码分支、完整提交和源树。发布信息见[同仓库分支发布记录](.agentdocs/workflow/REQ-20261116130906-双版本分支发布/20261127182539-收回同仓库分支发布.md)。

## 游戏开发

保存已有改动后切换对应版本，日常3D开发使用：

```sh
git switch codex/realistic
npm ci
npm run dev
```

插画版切换 `codex/illustrated`，照片版切换 `codex/photo`。各版独立运行 `npm test`、`npm run build`，完整命令、实现、素材及限制见对应分支 README/TESTING。main 的 `src/` 是历史快照，其普通 Vite 构建不代表线上游戏。

照片版以 `f258a19fba00ecc4dc62f39664a559698d20580b` 恢复会话54的 `motion-4`：照片素材、20种人物基础外观、二维网格连续变形动作；这是照片合成版本。只增加独立保存与发布适配，视觉和玩法以该历史基线为准，恢复后的验证见当前阶段记录。

3D版 `rig-5`：完整骨骼脚步与转向、起身走门开门返座、实际肢体与手掌、实体桌椅和统一深度阴影。53 项核心检查、15,000 组调度压力、本地完整流程和三段实际动作录像、正式站点 10 组浏览器流程通过；详见[写实分支三维返修记录](https://github.com/LeP-Ton/gamex-proctor-simulator/blob/codex/realistic/.agentdocs/workflow/REQ-20261113124409-监考模拟器/20261116134618-三维人物与场景返修.md)。

## 构建与发布

- 推送到某个版本分支时，GitHub Actions 测试、构建该分支的提交，并更新对应试玩目录。其它版本复用 `gh-pages` 中保存的构建文件。
- `main` 的入口相关提交发布选择页。通过 [发布工作流](https://github.com/LeP-Ton/gamex-proctor-simulator/actions/workflows/pages.yml) 手动运行时，可从 main 选择 `all`、`portal` 或单个版本。
- `gh-pages` 是生成产物的分支。工作流按顺序提交完整站点快照并上传到同一个 Pages 环境。

在 main 运行 `npm run test:pages` 验证入口和地址映射。运行 `npm run build:pages -- --output dist` 构建选择页文件。完整站点用 `scripts/assemble-pages.mjs` 从 Git 版本分支组装。

需求入口：[游戏实现](.agentdocs/workflow/REQ-20261113124409-监考模拟器/README.md) · [三版本发布](.agentdocs/workflow/REQ-20261116130906-双版本分支发布/README.md)。
