import test from "node:test";
import assert from "node:assert/strict";
import { propertyTitle } from "../src/utils/propertyTitle.js";

test("listing names describe the unit using only the selected configuration", () => {
  const home = { propertyType: "Apartment", purpose: "SALE", locality: "Baner", city: "Pune",
    configurations: [{ bedrooms: "2", carpetAreaSqFt: 577 }], projectName: "Pine" };
  assert.equal(propertyTitle(home), "2 BHK 577 Sqft Flat for Sale in Pine, Baner, Pune");
  assert.equal(propertyTitle({ ...home, propertyType: "Plot", projectName: null }), "Plot for Sale in Baner, Pune");
  assert.equal(propertyTitle({ ...home, purpose: "RENT", configurations: [
    { configurationLabel: "3BHK" }, { bedrooms: 2 }, { bedrooms: 3 }
  ] }), "3 BHK Flat for Rent in Pine, Baner, Pune");
});
