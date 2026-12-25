import test from "node:test";
import assert from "node:assert/strict";
import {today,monday,offset} from "../src/utils/visitDates.js";

test("Pune week rolls over on Monday at midnight IST",()=>{
  const midnight=Date.parse("2026-12-27T18:30:00Z");
  assert.equal(monday(today(midnight-1)),"2026-12-21");
  assert.equal(monday(today(midnight)),"2026-12-28");
  assert.equal(offset(monday(today(midnight)),7),"2027-01-04");
});
