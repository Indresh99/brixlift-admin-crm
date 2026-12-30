import test from "node:test";
import assert from "node:assert/strict";
import { propertyTitle } from "../src/utils/propertyTitle.js";

test("listing names describe the unit independently of the project", () => {
  const home = { propertyType: "Apartment", purpose: "SALE", locality: "Baner", city: "Pune",
    configurations: [{ bedrooms: "2" }], projectName: "Pine" };
  assert.equal(propertyTitle(home), "2 BHK Multistorey Apartment for Sale in Baner, Pune");
  assert.equal(propertyTitle({ ...home, propertyType: "Plot", projectName: null }), "Plot for Sale in Baner, Pune");
  assert.equal(propertyTitle({ ...home, purpose: "RENT", configurations: [
    { configurationLabel: "3BHK" }, { bedrooms: 2 }, { bedrooms: 3 }
  ] }), "2 / 3 BHK Multistorey Apartment for Rent in Baner, Pune");
});
