import test from "node:test";
import assert from "node:assert/strict";
import { access, copyFile, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import vm from "node:vm";
import { buildPages } from "../scripts/build-pages.mjs";

async function fixture(t) {
  const directory = await mkdtemp(path.join(os.tmpdir(), "proctor-portal-test-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const siteDir = path.join(directory, "source");
  await mkdir(siteDir);
  await copyFile(new URL("../sites/index.html", import.meta.url), path.join(siteDir, "index.html"));
  await copyFile(new URL("../sites/style.css", import.meta.url), path.join(siteDir, "style.css"));
  const faviconSource = path.join(directory, "favicon.svg");
  await writeFile(faviconSource, '<svg xmlns="http://www.w3.org/2000/svg"><title>版本选择页</title></svg>');
  return { output: path.join(directory, "output"), siteDir, faviconSource, directory };
}
function runRedirect(html, search, hash = "#复盘片段") {
  let result;
  const location = { href: `https://lep-ton.github.io/gamex-proctor-simulator/${search}${hash}`, search, hash, replace(value) { result = value; } };
  vm.runInNewContext(html.match(/<script>([\s\S]*?)<\/script>/)[1], { location, URL, URLSearchParams });
  return result;
}

test("选择页链接指向同仓库的三个版本目录", async t => {
  const options = await fixture(t);
  const manifest = await buildPages(options);
  assert.equal(manifest.schemaVersion, 3);
  assert.equal(manifest.mode, "branch-paths");
  assert.deepEqual(JSON.parse(await readFile(path.join(options.output, "manifest.json"), "utf8")), manifest);
  const html = await readFile(path.join(options.output, "index.html"), "utf8");
  assert.deepEqual(Object.keys(manifest.versions), ["illustrated", "photo", "realistic"]);
  for (const version of ["illustrated", "photo", "realistic"]) {
    const entry = manifest.versions[version];
    assert.equal(entry.sourceRepository, "LeP-Ton/gamex-proctor-simulator");
    assert.equal(entry.sourceBranch, `codex/${version}`);
    assert.equal(entry.url, `https://lep-ton.github.io/gamex-proctor-simulator/${version}/`);
    assert.equal(entry.provenanceUrl, `${entry.url}deployment.json`);
    assert.equal(entry.path, `${version}/`);
    assert.ok(html.includes(`href="./${entry.path}"`));
    await assert.rejects(access(path.join(options.output, version)), { code: "ENOENT" });
  }
  assert.deepEqual(Object.values(manifest.versions).map(entry => entry.storageKey), ["gamex-proctor-illustrated-v1", "gamex-proctor-photo-v1", "gamex-proctor-v1"]);
  assert.equal(new Set(Object.values(manifest.versions).map(entry => entry.storageKey)).size, 3);
  assert.equal((html.match(/<article class="version /g) ?? []).length, 3);
  for (const label of ["插画首版", "照片版", "3D版"]) assert.ok(html.includes(`<h2>${label}</h2>`));
  await access(path.join(options.output, ".nojekyll"));
  assert.equal(await readFile(path.join(options.output, "style.css"), "utf8"), await readFile(path.join(options.siteDir, "style.css"), "utf8"));
  assert.equal(await readFile(path.join(options.output, "favicon.svg"), "utf8"), await readFile(options.faviconSource, "utf8"));
});

test("旧根 motion-4 和调试书签前往同仓库版本目录并保留查询和片段", async t => {
  const options = await fixture(t);
  const manifest = await buildPages(options);
  const root = await readFile(path.join(options.output, "index.html"), "utf8");
  const cases = [
    ["?v=motion-4", "photo"],
    ["?v=motion-4&debug=1&seed=%E8%80%83%E5%9C%BA&x=a%26b&x=c", "photo"],
    ["?debug=1&seed=%E8%80%83%E5%9C%BA", "realistic"],
    ["?v=rig-5&debug=1&x=a%26b", "realistic"],
    ["?v=photo-3", "realistic"], ["?v=cctv-2&debug=1", "realistic"], ["?v=unknown", "realistic"],
  ];
  for (const [query, version] of cases) {
    assert.equal(runRedirect(root, query), new URL(`${manifest.versions[version].url}${query}#复盘片段`).href);
    assert.equal(runRedirect(root, query, "#replay=%E7%AC%AC%E4%B8%80%E5%B1%80&at=12"), `${manifest.versions[version].url}${query}#replay=%E7%AC%AC%E4%B8%80%E5%B1%80&at=12`);
  }
  assert.equal(runRedirect(root, ""), undefined);
  assert.equal(runRedirect(root, "?from=bookmark"), undefined);

});

test("缺少选择页资源或存在越界资源时，保留已有完整输出", async t => {
  const options = await fixture(t);
  await buildPages(options);
  const previous = await readFile(path.join(options.output, "manifest.json"), "utf8");
  await writeFile(path.join(options.output, "保留.txt"), "上一份完整产物");
  await rm(path.join(options.siteDir, "style.css"));
  await assert.rejects(buildPages(options), /普通源文件/);
  assert.equal(await readFile(path.join(options.output, "保留.txt"), "utf8"), "上一份完整产物");
  await writeFile(path.join(options.siteDir, "style.css"), "body{color:#123}");
  const html = await readFile(path.join(options.siteDir, "index.html"), "utf8");
  await writeFile(path.join(options.siteDir, "index.html"), html.replace("./style.css", "../private.css"));
  await assert.rejects(buildPages(options), /限定.*相对地址/);
  assert.equal(await readFile(path.join(options.output, "manifest.json"), "utf8"), previous);
  await writeFile(path.join(options.siteDir, "index.html"), html);
  await writeFile(path.join(options.siteDir, "index.html"), html.replace('href="./photo/"', 'href="https://example.test/"'));
  await assert.rejects(buildPages(options), /缺少版本入口/);
  assert.equal(await readFile(path.join(options.output, "保留.txt"), "utf8"), "上一份完整产物");
  await writeFile(path.join(options.siteDir, "index.html"), html);
  await buildPages(options);
  await assert.rejects(access(path.join(options.output, "保留.txt")), { code: "ENOENT" });
});

test("拒绝覆盖源目录、根目录及符号链接输出，防止路径别名绕过边界", async t => {
  const options = await fixture(t);
  for (const output of [path.parse(options.directory).root, options.siteDir, path.join(options.siteDir, "dist"), options.directory]) await assert.rejects(buildPages({ ...options, output }), /根目录|不能互相包含/);
  const alias = path.join(options.directory, "alias");
  await symlink(options.siteDir, alias, "dir");
  await assert.rejects(buildPages({ ...options, output: path.join(alias, "nested") }), /不能互相包含/);
  const outputLink = path.join(options.directory, "output-link");
  await symlink(options.siteDir, outputLink, "dir");
  await assert.rejects(buildPages({ ...options, output: outputLink }), /不能是文件或符号链接/);
  assert.ok((await readFile(path.join(options.siteDir, "index.html"), "utf8")).includes("监考模拟器"));
});
