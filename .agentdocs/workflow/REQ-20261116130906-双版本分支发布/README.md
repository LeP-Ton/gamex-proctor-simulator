# 三版本分支发布

- 需求 ID 为 REQ-20261116130906。创建于 2026-11-16 13:09:06（Asia/Shanghai）。
- 用户在会话-99 前的问题中明确了同一 GitHub 仓库使用探索分支发布的要求。三个游戏版本继续分别维护，部署收回 `LeP-Ton/gamex-proctor-simulator`。
- 同仓库 Pages 已上线，三个分支构建、单版本发布和正式浏览器验收通过。[本次阶段记录](20261127182539-收回同仓库分支发布.md)。

## 当前方案与验收

| 版本 | 源码分支 | Pages 路径 |
| --- | --- | --- |
| 插画首版，会话-14 | `codex/illustrated` | `/gamex-proctor-simulator/illustrated/` |
| 照片版，会话-54，`motion-4` | `codex/photo` | `/gamex-proctor-simulator/photo/` |
| 3D 版，会话-88，`rig-5` | `codex/realistic` | `/gamex-proctor-simulator/realistic/` |

- GitHub Pages 每个仓库有一个站点。分支更新时只构建自己的版本，产物分支 `gh-pages` 保存三个目录和选择页的完整快照。
- 三个目录可开局、举报和结算，对应 `deployment.json` 可定位实际源分支和提交。旧根书签保留查询与片段。
- 插画、照片、3D 沿用 `gamex-proctor-illustrated-v1`、`gamex-proctor-photo-v1`、`gamex-proctor-v1`，保持原域名下各版成绩可读。
- 三个旧部署仓库记录了之前的独立镜像方案。删除会影响旧试玩地址，需用户明确确认。

## 阶段记录

- [同仓库分支发布](20261127182539-收回同仓库分支发布.md)记载本次纠正、Git 提交和验证。
- [照片版恢复与原三仓库部署](20261116161718-照片版独立发布.md)保留会话-54 基线、独立存档及当时的三个镜像发布结果。
- [两仓库阶段](20261116134658-独立部署返修.md)与[最初的双子目录阶段](20261116130906-双版本发布.md)保留对应时点的交付记录。
- [游戏实现与视觉升级](../REQ-20261113124409-监考模拟器/README.md)。
