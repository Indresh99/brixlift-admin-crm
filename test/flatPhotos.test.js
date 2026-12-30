import test from "node:test";
import assert from "node:assert/strict";
import { flatPhotos, makeMain } from "../src/utils/flatPhotos.js";

test("legacy and imported images only initialize the original flat", () => {
  const imported = {mainImageUrl:"a", imageUrlsText:"a\nb"};
  assert.deepEqual(flatPhotos(imported, {}, 0), ["a","b"]);
  assert.deepEqual(flatPhotos(imported, {}, 1), []);
  assert.deepEqual(flatPhotos(imported, {photoUrls:["c"]}, 0), ["c"]);
  assert.deepEqual(flatPhotos({imageUrls:["a","b"]}, {}, 0), ["a","b"]);
});

test("changing the cover preserves the gallery without modifying the source", () => {
  const photos = ["a","b","c"];
  assert.deepEqual(makeMain(photos,"b"), ["b","a","c"]);
  assert.deepEqual(photos, ["a","b","c"]);
});
