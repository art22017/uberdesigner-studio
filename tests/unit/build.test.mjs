import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { ensureBuild } from "../../runtime/server/build.ts";
import { stackSupport, buildConfig } from "../../runtime/server/adapters.ts";

test("custom static build serializes, rebuilds changed input, reports errors and recovers", async () => {
  const root = mkdtempSync(join(tmpdir(), "studio-build-"));
  mkdirSync(join(root, "public"));
  writeFileSync(join(root, "source.js"), 'globalThis.title = "First";');
  writeFileSync(join(root, "build.cjs"), `const fs=require('node:fs');const source=fs.readFileSync('source.js','utf8');new Function(source);fs.appendFileSync('runs','x');fs.writeFileSync('public/index.html','<h1>Built</h1>');fs.writeFileSync('public/app.js',source);`);
  writeFileSync(join(root, "inspector.build.json"), JSON.stringify({command:["node","build.cjs"],publicDir:"public",sourceDirs:["."],inputs:["source.js","build.cjs"],exclude:["public"]}));
  assert.equal(stackSupport(root).adapter.id, "custom-build");
  await Promise.all([ensureBuild(root), ensureBuild(root), ensureBuild(root)]);
  assert.equal(readFileSync(join(root,"runs"),"utf8"), "x");
  writeFileSync(join(root,"source.js"), 'globalThis.title = "Second";');
  await ensureBuild(root);
  assert.match(readFileSync(join(root,"public/app.js"),"utf8"), /Second/);
  writeFileSync(join(root,"source.js"), 'const = broken');
  await assert.rejects(ensureBuild(root), /Build failed/);
  await assert.rejects(ensureBuild(root), /Build failed/);
  writeFileSync(join(root,"source.js"), 'globalThis.title = "Recovered";');
  await ensureBuild(root);
  assert.match(readFileSync(join(root,"public/app.js"),"utf8"), /Recovered/);
  const config = JSON.parse(readFileSync(join(root,"inspector.build.json"),"utf8"));
  config.publicDir = "../outside";
  writeFileSync(join(root,"inspector.build.json"),JSON.stringify(config));
  assert.throws(() => buildConfig(root), /stay inside/);
});

test("a build script or JSX sources cannot silently become a plain HTML site", () => {
  const root = mkdtempSync(join(tmpdir(), "studio-detect-"));
  mkdirSync(join(root,"scripts"));
  writeFileSync(join(root,"index.html"), '<html></html>');
  writeFileSync(join(root,"scripts/build-site-js.cjs"), '');
  assert.equal(stackSupport(root).ok, false);
  assert.match(stackSupport(root).why, /inspector.build.json/);
});
