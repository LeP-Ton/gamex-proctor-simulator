import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { appendFile, cp, mkdir, mkdtemp, readFile, readdir, rename, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { buildPages, repository, versions } from "./build-pages.mjs";

const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const shaPattern = /^[a-f\d]{40}$/;
const remote = process.env.PROCTOR_PAGES_REMOTE || "origin";
const branch = process.env.PROCTOR_PAGES_REF || git("branch", "--show-current");
const commit = process.env.PROCTOR_PAGES_COMMIT || git("rev-parse", "HEAD");
const artifactsRef = `refs/remotes/${remote}/gh-pages`;
const baseline = git("for-each-ref", "--format=%(objectname)", artifactsRef);
const fromVersion = Object.keys(versions).find(name => versions[name].sourceBranch === branch);
const requested = process.env.PROCTOR_PAGES_TARGET;
const target = requested || fromVersion || (baseline ? "portal" : "all");

assert.match(commit, shaPattern, "发布须使用完整源码 SHA");
assert.ok(branch === "main" || fromVersion, `无发布入口的分支：${branch}`);
assert.ok(target === "all" || target === "portal" || Object.hasOwn(versions, target), `无效发布目标：${target}`);
assert.ok(branch === "main" || target === fromVersion, "版本分支只能发布自己的目录");
assert.ok(baseline || target === "all", "首次发布须从 main 选择 all");
assert.equal(process.argv.length, 3, "用法：node scripts/assemble-pages.mjs <新的产物目录>");

function isAncestor(older, newer) {
  try {
    git("merge-base", "--is-ancestor", older, newer);
    return true;
  } catch (error) {
    if (error.status === 1) return false;
    throw error;
  }
}

function shouldReplace(previous, next) {
  if (!previous || previous === next) return true;
  assert.match(previous, shaPattern, "已保存产物缺少有效的源码 SHA");
  if (isAncestor(previous, next)) return true;
  assert.ok(isAncestor(next, previous), "源码历史分叉，无法确认产物更新顺序");
  console.log(`已保存更新的产物 ${previous}，跳过较早提交 ${next}`);
  return false;
}

async function readJson(file) {
  try {
    return JSON.parse(await readFile(file, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return undefined;
    throw error;
  }
}

function archive(ref, destination) {
  const bytes = execFileSync("git", ["archive", ref], { maxBuffer: 64 * 1024 * 1024 });
  execFileSync("tar", ["-xf", "-", "-C", destination], { input: bytes });
}

async function validateFiles(folder) {
  for (const entry of await readdir(folder, { withFileTypes: true })) {
    const file = path.join(folder, entry.name);
    if (entry.isDirectory() && entry.name !== ".git") await validateFiles(file);
    else assert.ok(entry.isFile() && entry.name !== ".git", `产物必须为普通文件或目录：${file}`);
  }
}

async function validateGame(folder) {
  const html = await readFile(path.join(folder, "index.html"), "utf8");
  const resources = [...html.matchAll(/<(?:script|link|img|source|video)\b[^>]*?\b(?:src|href)=["']([^"']+)["']/gi)];
  assert.ok(resources.some(([tag]) => tag.startsWith("<script")), `缺少实际游戏入口：${folder}`);
  for (const [, url] of resources) {
    const relative = decodeURIComponent(url.split(/[?#]/, 1)[0]);
    const file = path.resolve(folder, relative);
    assert.ok(relative.startsWith("./") && file.startsWith(folder + path.sep), `游戏资源必须位于自身目录：${url}`);
    assert.ok((await stat(file)).isFile(), `游戏资源不是普通文件：${url}`);
  }
}

const output = path.resolve(process.argv[2]);
await mkdir(path.dirname(output), { recursive: true });
const temporary = await mkdtemp(path.join(path.dirname(output), ".pages-release-"));
try {
  const site = path.join(temporary, "site");
  await mkdir(site);
  if (baseline) archive(baseline, site);
  await validateFiles(site);
  if (target === "all" || target === "portal") {
    const source = git("rev-parse", "HEAD");
    const previous = await readJson(path.join(site, "manifest.json"));
    if (shouldReplace(previous?.portalCommit, source)) {
      const portal = path.join(temporary, "portal");
      const manifest = await buildPages({ output: portal });
      await cp(portal, site, { recursive: true });
      await writeFile(path.join(site, "manifest.json"), JSON.stringify({ ...manifest, portalCommit: source }, null, 2) + "\n");
    }
  }

  for (const [version, info] of Object.entries(versions)) {
    if (target !== "all" && target !== version) continue;
    const tip = git("rev-parse", `refs/remotes/${remote}/${info.sourceBranch}^{commit}`);
    const source = fromVersion ? commit : tip;
    assert.ok(isAncestor(source, tip), `提交 ${source} 不属于 ${info.sourceBranch}`);
    const destination = path.join(site, version);
    const previous = await readJson(path.join(destination, "deployment.json"));
    if (!shouldReplace(previous?.sourceCommit, source)) continue;

    console.log(`测试和构建 ${info.sourceBranch} @ ${source}`);
    const project = path.join(temporary, version);
    await mkdir(project);
    archive(source, project);
    for (const args of [["ci", "--no-audit", "--no-fund"], ["test"], ["run", "build"]]) {
      execFileSync("npm", args, { cwd: project, stdio: "inherit" });
    }
    const dist = path.join(project, "dist");
    await validateFiles(dist);
    await validateGame(dist);
    await rm(destination, { recursive: true, force: true });
    await cp(dist, destination, { recursive: true });
    await writeFile(path.join(destination, "deployment.json"), JSON.stringify({
      schemaVersion: 1, version, sourceRepository: repository, sourceBranch: info.sourceBranch,
      sourceCommit: source, sourceTree: git("rev-parse", `${source}^{tree}`),
      deploymentRepository: repository, deploymentBranch: "gh-pages",
    }, null, 2) + "\n");
  }

  const manifest = await readJson(path.join(site, "manifest.json"));
  assert.equal(manifest?.mode, "branch-paths", "产物缺少版本选择入口");
  for (const [version, info] of Object.entries(versions)) {
    const folder = path.join(site, version);
    await validateGame(folder);
    const provenance = await readJson(path.join(folder, "deployment.json"));
    assert.equal(provenance?.sourceBranch, info.sourceBranch);
    assert.match(provenance.sourceCommit, shaPattern);
  }
  // 只写入新的输出目录，任一版本构建失败时不改写已发布快照。
  await mkdir(output);
  try {
    await rename(site, output);
  } catch (error) {
    await rm(output, { recursive: true });
    throw error;
  }
} finally {
  await rm(temporary, { recursive: true, force: true });
}

if (process.env.GITHUB_OUTPUT) {
  await appendFile(process.env.GITHUB_OUTPUT, `baseline=${baseline || "absent"}\n`);
}
console.log(`已生成 Pages 产物：${output}（更新目标 ${target}）`);
