import test from "node:test";
import assert from "node:assert/strict";
import { importProject, projectSummary } from "../src/utils/projectImport.js";
import { mapMagicbricks } from "../src/utils/magicbricks.js";

test("sends only the reviewed id and waits for the saved project", async () => {
  const calls = [];
  const api = {
    importProject: project => { calls.push(project); return { jobId: "job", state: "COPYING" }; },
    importStatus: token => { calls.push(token); return { state: "SAVED", projectId: 71 }; },
  };
  assert.equal(await importProject(api, 123, () => calls.push("wait")), 71);
  assert.deepEqual(calls, ["123", "wait", "job"]);
  assert.equal(projectSummary({ developer: { name: "Builder" }, status: "Ready" }), "Builder · Ready");
});

test("reports transfer failure and rejects missing IDs", async () => {
  const api = { importProject: () => ({ state: "FAILED", message: "Brochure unavailable" }) };
  await assert.rejects(importProject(api, "123"), /Brochure unavailable/);
  await assert.rejects(importProject(api, null), /Missing Magicbricks/);
});

test("includes the project brochure with property imports for server-side copying", () => {
  const brochure = "https://img.staticmb.com/test.pdf";
  assert.equal(mapMagicbricks({ id: "1", project: { brochure } }).brochureUrl, brochure);
});
