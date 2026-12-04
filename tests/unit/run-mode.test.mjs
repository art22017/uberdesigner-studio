import assert from "node:assert/strict";
import { test } from "node:test";
import { modeOf, selectedContext } from "../../runtime/panel-src/inspector/run-mode.ts";

test("an unmapped picked object uses source discovery and retains its exact selection", () => {
 const part={id:"pick-hero",label:"hero hist",edit:[],targets:[{selector:"#root > main > section > img"}]};
 assert.equal(modeOf(part),"project");
 const context=selectedContext(part,"/hist/listed/");
 assert.match(context,/hero hist/); assert.match(context,/hist\/listed/); assert.match(context,/#root > main > section > img/);
 assert.equal(modeOf(part,["src/App.jsx"]),"part");
 assert.equal(modeOf({...part,edit:["src/App.jsx"]}),"part");
 assert.equal(modeOf({id:"site",edit:[]}),"project");
 assert.equal(selectedContext({id:"site",label:"Site",targets:[]},"/"),"");
});
