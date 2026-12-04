import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { modelCatalog } from "../../runtime/server/models.ts";

test("model catalog exposes visible model IDs and only supported reasoning efforts", () => {
 const home = mkdtempSync(join(tmpdir(), "studio-models-"));
 writeFileSync(join(home,"models_cache.json"),JSON.stringify({models:[
  {slug:"test-sol",display_name:"Test Sol",visibility:"list",default_reasoning_level:"low",supported_reasoning_levels:[{effort:"low"},{effort:"ultra"},{effort:"invalid"}]},
  {slug:"hidden",visibility:"hide"}, {slug:"bad id",visibility:"list"}
 ]}));
 assert.deepEqual(modelCatalog(home),{models:[{id:"test-sol",label:"Test Sol",efforts:["low","ultra"],defaultEffort:"low"}]});
 writeFileSync(join(home,"models_cache.json"),'invalid JSON');
 assert.equal(modelCatalog(home).models.length,0);
 assert.ok(modelCatalog(home).warning);
});
