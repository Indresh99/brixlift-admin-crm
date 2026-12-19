import { readPath, withField } from "./projectEdit.js";
import { detailSections, groups } from "./projectFields.js";

function text(value) {
  if (typeof value !== "string" && typeof value !== "number") return "";
  const trimmed = String(value).trim();
  return /^(?:https?:)?\/\//i.test(trimmed) ? "" : trimmed;
}

function fieldValue(raw, kind) {
  if (kind === "list" && Array.isArray(raw)) return raw.map(text).filter(Boolean).join(", ");
  const value = text(raw);
  if (!value) return null;
  if (["number", "coordinate", "count"].includes(kind)) {
    return Number.isFinite(Number(value)) ? Number(value) : null;
  }
  if (kind === "month" && !/^\d{4}-(0[1-9]|1[0-2])$/.test(value)) return null;
  return value;
}

function importRow(row, fields) {
  let result = {};
  for (const [path, , kind] of fields) {
    const value = fieldValue(readPath(row, path), kind);
    if (value != null) result = withField(result, path, value);
  }
  return result;
}

const requiredFields = {
  amenities: ["name"],
  unit_plans: ["configuration"],
  "locality.nearby_places": ["name"],
  faqs: ["question", "answer"],
};

function mediaUrl(value) {
  if (typeof value !== "string") return null;
  const raw = value.trim();
  try {
    const url = new URL(raw.startsWith("//") ? "https:" + raw : raw);
    if (url.username || url.password || !["https:", "http:"].includes(url.protocol)) return null;
    url.protocol = "https:";
    return url.href;
  } catch {
    return null;
  }
}

// Reference links are kept out of edits, including URLs nested inside plans and gallery rows.
function referenceMedia(record) {
  const gallery = record.gallery;
  const images = new Map();
  function add(value, label, kind = "image") {
    const url = mediaUrl(value);
    if (url && !images.has(url)) images.set(url, { url, label, kind });
  }
  const list = value => Array.isArray(value) ? value : [];
  add(record.image, "Project photo");
  for (const photo of list(gallery?.photos)) {
    add(photo?.link ?? photo?.url ?? photo, text(photo?.caption) || "Project photo");
  }
  for (const url of list(gallery?.floor_plans)) add(url, "Floor plan");
  for (const url of list(gallery?.construction_photos)) add(url, "Construction photo");
  for (const plan of list(record.unit_plans)) add(plan?.floor_plan, text(plan?.configuration) || "Floor plan");
  add(record.developer?.logo, "Developer logo", "logo");
  return {
    images: [...images.values()],
    brochure: mediaUrl(gallery?.brochure) || mediaUrl(record.brochure),
    ...(record.gallery_unavailable || (!gallery && record.image_count > 1) ? { missingGallery: true } : {}),
  };
}

export function projectsFromExport(payload) {
  const source = payload?.data ?? payload;
  const records = Array.isArray(source?.results) ? source.results : [source];
  if (!records.length) throw Error("The project export contains no projects.");
  const projects = records.map((record, index) => ({
    position: index + 1,
    ...projectDraft(record, source),
  }));
  if (projects.every(project => project.error)) throw Error(projects[0].error);
  return projects;
}

function projectDraft(record, source) {
  if (!record || typeof record !== "object" || Array.isArray(record)) {
    return { error: "The export file does not contain a project record." };
  }
  const name = text(record.name) || text(record.project?.name) || text(record.title);
  if (!name) return { error: "The project export is missing a project name." };

  // Only seed editable catalogue fields. Workflow, source IDs and media stay local to the CRM.
  const edits = { name, status: "Review" };
  const location = {
    ...record.location,
    city: record.location?.city ?? source.city,
    locality: record.location?.locality ?? source.locality,
  };
  const details = { ...record, location };
  for (const [path, , kind] of Object.values(detailSections).flat()) {
    const value = fieldValue(readPath(details, path), kind);
    if (value != null && value !== "") edits["details." + path] = value;
  }
  for (const [path, , , fields] of groups) {
    const rows = readPath(details, path);
    if (!Array.isArray(rows)) continue;
    const items = rows.map(row => importRow(row, fields))
      .filter(item => requiredFields[path].every(key => item[key]));
    if (items.length) edits["details." + path] = items;
  }
  return { edits, media: referenceMedia(record) };
}
