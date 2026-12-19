import assert from "node:assert/strict";
import test from "node:test";
import { mapMagicbricks } from "../src/utils/magicbricks.js";
import { insightsPayload } from "../src/utils/propertyInsights.js";

test("imports public facts with month precision and aligns sparse rate series", () => {
  const listing = mapMagicbricks({
    id: "12", lister: { phone: "private" },
    possession: { available_from: "2029-12" }, project: { possession_by: "2030-12" },
    amenities: [{ name: "Power Back Up" }, { name: "Gymnasium" }, { name: "Sky deck" }],
    price: { currency: "INR", booking_amount: 0, includes_other_charges: false },
    nearby_places: [{ name: "School", distance_km: 0, latitude: 18 }],
    price_trend: { unit: "INR per sqft", months: ["2026-10", "2026-11"], series: [
      { kind: "Locality Average", values: [null, 8875] }, { kind: "This Project", values: [10556, 9745] },
    ] },
  });
  const facts = insightsPayload(listing.insights);
  assert.deepEqual(listing.amenities, ["POWER_BACKUP", "GYM"]);
  assert.equal(facts.extraAmenities, "Sky deck");
  assert.equal(facts.availableMonth, "2029-12");
  assert.equal(facts.projectPossessionMonth, "2030-12");
  assert.equal(facts.bookingAmount, 0);
  assert.equal(facts.includesOtherCharges, false);
  assert.deepEqual(facts.nearbyPlaces, [{ name: "School", distanceKm: 0 }]);
  assert.deepEqual(facts.monthlyRates, [
    { month: "2026-10", project: 10556 }, { month: "2026-11", project: 9745, locality: 8875 },
  ]);
  assert.doesNotMatch(JSON.stringify(facts), /private/);
});

test("clears edited values and catches missing or duplicate monthly entries", () => {
  assert.deepEqual(insightsPayload({ facing: " ", nearbyPlaces: [{}] }), { nearbyPlaces: [], monthlyRates: [] });
  const row = { month: "2026-11", project: 9745 };
  assert.throws(() => insightsPayload({ monthlyRates: [row, row] }), /one price/);
  assert.throws(() => insightsPayload({ monthlyRates: [{ month: row.month }] }), /at least one/);
});
