import test from "node:test";
import assert from "node:assert/strict";
import { mergePages, movePhoto, pageForm } from "../src/utils/projectMedia.js";

test("only approved unique pages enter the gallery and the existing cover survives",()=>{
  const rows = [{link:"a",caption:"Original"}];
  const merged = mergePages(rows,[{decision:"EXCLUDED",url:"b"},{decision:"UNREVIEWED",url:"c"},
    {decision:"SELECTED",url:"a"},{decision:"SELECTED",url:"d",alt:"Kitchen",category:"interior"}]);
  assert.deepEqual(merged.map(p=>p.link),["a","d"]);
  assert.equal(merged[0].caption,"Original");
  assert.equal(merged[1].alt,"Kitchen");
  assert.equal(movePhoto(merged,1,0)[0].link,"d");
  assert.equal(merged[0].link,"a");
});
test("review payload restores crop and excludes server asset fields",()=>{
  const page=pageForm({page:3,url:"old",decision:"SELECTED",rotation:90,left:3});
  assert.equal(page.left,3);
  assert.equal(page.rotation,90);
  assert.equal(page.category,"gallery");
  assert.equal(page.url,undefined);
});
