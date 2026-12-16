import assert from "node:assert/strict";
import test from "node:test";
import { magicbricksPhotos, mapMagicbricks, previewRequest, previewPhotos } from "../src/utils/magicbricks.js";

test("similar listings accept captioned project paths and reject traversal", () => {
  const path = "2025/07/01/Project-Photo-1-Aqua_410_1440.jpg";
  for (const caption of ["null", "Project View"]) {
    assert.deepEqual(magicbricksPhotos({ image: caption + "|" + path }),
      ["https://img.staticmb.com/mbimages/project/" + path]);
  }
  assert.deepEqual(magicbricksPhotos({ image: "null|2025/07/01/../photo.jpg" }), []);
  assert.deepEqual(previewRequest({ id: "86323803" }, false), ["properties/details", { property: "86323803" }]);
});

test("location previews only use matching locality listings", () => {
  const place = { type: "locality", id: "84647", city: { name: "Pune" } };
  assert.deepEqual(previewRequest(place, true, "", "sale"),
    ["properties/search", { city: "Pune", locality: "84647", listing_type: "sale" }]);
  const results = [101663, 84647].map(id => ({
    location: { locality: { id } }, images: { cover: "https://img.staticmb.com/" + id + ".jpg" },
  }));
  assert.deepEqual(previewPhotos({ results }, place.id), ["https://img.staticmb.com/84647.jpg"]);
  assert.equal(previewRequest({ type: "paying_guest", id: "123" }, true, "Pune"), null);
});

test("collects cover, similar and project photos in order without duplicates or unrelated hosts", () => {
  const cover = "https://img.staticmb.com/cover.jpg";
  const second = "https://www.magicbricks.com/second.jpg";
  assert.deepEqual(magicbricksPhotos({ images: { cover, all: [cover, second, null] } }), [cover, second]);
  assert.deepEqual(magicbricksPhotos({ image: cover }), [cover]);
  assert.deepEqual(magicbricksPhotos({ gallery: { photos: [{ link: second }] } }), [second]);
  assert.deepEqual(magicbricksPhotos({ image: "https://staticmb.com.example.org/a.jpg" }), []);
  assert.deepEqual(magicbricksPhotos({}), []);
});

test("maps a rental into a reviewable listing with a stable duplicate key", () => {
  const listing = mapMagicbricks({
    id: "12345", listing_type: "rent", property_type: "Multistorey Apartment",
    price: { amount: 27000, currency: "INR" }, floor: { number: 0 },
    area: { carpet: { value: 70, unit: "sqm" }, covered: { value: 940, unit: "sqft" } },
    location: { city: { name: "Pune" } }, project: { name: "Example" },
    images: { cover: "https://img.staticmb.com/a.jpg", all: ["javascript:alert(1)", "https://img.staticmb.com/a.jpg"] },
    amenities: [{ name: "Power Backup" }, { name: "Unknown" }],
  });
  assert.equal(listing.propertyCode, "MB-12345");
  assert.equal(listing.status, "DRAFT");
  assert.equal(listing.purpose, "RENT");
  assert.equal(listing.propertyType, "Apartment");
  assert.equal(listing.price, 27000);
  assert.equal(listing.floorNumber, 0);
  assert.equal(listing.carpetAreaSqFt, 753);
  assert.equal(listing.builtUpAreaSqFt, 940);
  assert.equal(listing.city, "Pune");
  assert.equal(listing.projectName, "Example");
  assert.deepEqual(listing.imageUrls, ["https://img.staticmb.com/a.jpg"]);
  assert.deepEqual(listing.amenities, ["POWER_BACKUP"]);
});

test("leaves unknown fields for review and rejects missing IDs", () => {
  assert.throws(() => mapMagicbricks({}), /listing ID/);
  const listing = mapMagicbricks({ id: "12", area: { carpet: { unit: "unknown", value: 45 } } });
  assert.equal(listing.carpetAreaSqFt, "");
  assert.equal(listing.propertyType, "");
  assert.equal(listing.price, "");
  assert.deepEqual(listing.amenities, []);
});
