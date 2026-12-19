import test from "node:test";
import assert from "node:assert/strict";
import { projectsFromExport } from "../src/utils/projectExport.js";
import { newProjectPayload } from "../src/utils/projectEdit.js";

test("search export preserves file order and produces independent drafts without external media", () => {
  const url = "https://example.org/file";
  const first = {
    name: "Pyramid Axis", id: "5126797", status: "Ready To Move", bedrooms: [],
    developer: { id: "72356", name: "Developer", logo: url },
    price: { min: 3328872, max: 91341000, currency: "INR" },
    location: { city: null, locality: { id: "88646", name: "Baner" } },
    amenities: [null, { id: "12209", name: "Security", icon: url }],
    link: url, brochure: url, video: url, gallery: { photos: [null, { link: url }] },
    rank: 20, notes: "private", manager: "Someone", budget: 1,
  };
  const projects = projectsFromExport({ source: "/projects/search", data: {
    city: { name: "Pune" }, results: [first, { name: "Second", bedrooms: [2, 3] }],
  } });
  assert.deepEqual(projects.map(p => p.edits.name), ["Pyramid Axis", "Second"]);
  assert.deepEqual(newProjectPayload(projects[1].edits), {
    name: "Second", status: "Review", details: {
      bedrooms: [2, 3], location: { city: { name: "Pune" } },
    },
  });
  assert.deepEqual(newProjectPayload(projects[0].edits), {
    name: first.name, status: "Review", details: {
      status: first.status, developer: { name: "Developer" },
      price: { min: 3328872, max: 91341000 },
      location: { city: { name: "Pune" }, locality: { name: "Baner" } },
      amenities: [{ name: "Security" }],
    },
  });
});

test("all 20 results remain selectable by position even with duplicate names", () => {
  const results = Array.from({ length: 20 }, (_, i) => ({ name: "Homes", total_units: i + 1 }));
  const drafts = projectsFromExport({ data: { count: 97, results } });
  assert.equal(drafts.length, 20);
  assert.equal(drafts[19].position, 20);
  assert.equal(newProjectPayload(drafts[19].edits).details.total_units, 20);
});

test("an unavailable row does not block a later project", () => {
  const drafts = projectsFromExport({ results: [null, { name: "Homes" }] });
  assert.match(drafts[0].error, /project record/);
  assert.equal(drafts[1].edits.name, "Homes");
});

test("each project's reference files stay separate from the create request", () => {
  const image = "https://example.org/photo.jpg";
  const brochure = "https://example.org/file.pdf";
  const plan = "https://example.org/plan.jpg";
  const [first, second] = projectsFromExport({ results: [
    { name: "One", image, brochure },
    { name: "Two", gallery: {
      photos: [null, { link: image, caption: "Lobby" }, image],
      brochure, floor_plans: [plan], construction_photos: ["//example.org/site.jpg"],
    }, developer: { logo: "https://example.org/logo.jpg" },
    unit_plans: [{ configuration: "3 BHK", floor_plan: plan }] },
  ] });
  assert.deepEqual(first.media.images.map(i => i.url), [image]);
  assert.equal(first.media.brochure, brochure);
  assert.equal(second.media.brochure, brochure);
  assert.deepEqual(second.media.images.map(i => i.url),
    [image, plan, "https://example.org/site.jpg", "https://example.org/logo.jpg"]);
  assert.equal(second.media.images[0].label, "Lobby");
  assert.deepEqual(newProjectPayload(second.edits), {
    name: "Two", status: "Review", details: { unit_plans: [{ configuration: "3 BHK" }] },
  });
});

test("unsafe or malformed media references are ignored", () => {
  const [project] = projectsFromExport({ name: "Homes", image: "javascript:alert(1)",
    brochure: "data:text/html,hello", gallery: { photos: ["/local", "https://user:pass@example.org/p.jpg"] } });
  assert.deepEqual(project.media, { images: [], brochure: null });
});

test("gallery counts come from each project's links, separately from logo and reported count", () => {
  const photo = n => "https://example.org/" + n + ".jpg";
  const [one, two] = projectsFromExport({ data: { results: [
    { name: "One", image: photo(1), image_count: 59, developer: { logo: photo(0) } },
    { name: "Two", image: photo(2), gallery: { photos: [{ link: photo(2) }, { link: photo(3) }],
      floor_plans: [photo(4)], construction_photos: [photo(5)] } },
  ] } });
  assert.equal(one.media.missingGallery, true);
  assert.deepEqual(one.media.images.filter(i => i.kind !== "logo").map(i => i.url), [photo(1)]);
  assert.deepEqual(two.media.images.map(i => i.url), [2,3,4,5].map(photo));
  assert.deepEqual(newProjectPayload(two.edits), { name: "Two", status: "Review" });
});

test("detail lists, user edits and manual media survive creation", () => {
  const [{ edits }] = projectsFromExport({ data: {
    name: "Homes", bedrooms: [2, 3], approved_by_banks: ["Bank"],
    rera: { ids: ["A", "B"] }, location: null, developer: null,
    unit_plans: [null, { configuration: "2 BHK", floor_plan: "https://example.org/image",
      carpet_area: { value: "850", unit: "sqft" } }],
    faqs: [null, { question: "Where?", answer: "Pune" }],
    locality: { nearby_places: [null, { name: "School", distance_km: 0 }] },
  } });
  const logo = "https://bucket.test/logo.png";
  assert.deepEqual(newProjectPayload({ ...edits, name: "Edited", "details.developer.logo": logo }), {
    name: "Edited", status: "Review", details: {
      bedrooms: [2, 3], approved_by_banks: ["Bank"], rera: { ids: ["A", "B"] },
      unit_plans: [{ configuration: "2 BHK", carpet_area: { value: 850, unit: "sqft" } }],
      faqs: [{ question: "Where?", answer: "Pune" }],
      locality: { nearby_places: [{ name: "School", distance_km: 0 }] },
      developer: { logo },
    },
  });
});

test("missing and invalid results give an import error", () => {
  assert.throws(() => projectsFromExport(null), /project record/);
  assert.throws(() => projectsFromExport({ data: { results: [] } }), /no projects/);
  assert.throws(() => projectsFromExport({ results: [null] }), /project record/);
  assert.throws(() => projectsFromExport({ name: " " }), /project name/);
});
