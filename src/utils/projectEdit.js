export const readPath = (record, path) => path.split(".").reduce((obj,key) => obj?.[key], record);

export function withField(record, path, value) {
  const [key, ...rest] = path.split(".");
  return { ...record, [key]: rest.length ? withField(record?.[key], rest.join("."), value) : value };
}

export function projectForm(row) {
  return {
    name: row.name, manager: row.managerName, deadline: row.deadlineDate, budget: row.budgetAmount,
    status: row.status, notes: row.notes, details: row.details, ...(row.evidence ? { evidence: row.evidence } : {}),
  };
}

export function projectChanges(original, edits) {
  let patch = {};
  for (const [path, raw] of Object.entries(edits)) {
    if (raw === undefined) continue;
    let value = typeof raw === "string" ? raw.trim() || null : raw;
    if (path === "details.bedrooms") {
      value = value ? value.split(",").map(Number) : [];
      if (value.some(n => !Number.isInteger(n) || n < 1)) throw Error("Enter whole bedroom counts separated by commas.");
    }
    if (["details.rera.ids", "details.approved_by_banks"].includes(path)) {
      value = (value || "").split(",").map(s => s.trim()).filter(Boolean);
    }
    if (JSON.stringify(value) !== JSON.stringify(readPath(original, path) ?? null))
      patch = withField(patch, path, value);
  }
  if (patch.name === null) throw Error("Enter a project name.");
  const cost = { ...original.details?.price, ...patch.details?.price };
  for (const [low,high] of [["min","max"],["per_sqft_min","per_sqft_max"]]) {
    if (cost[low] != null && cost[high] != null && cost[low] > cost[high])
      throw Error("Minimum price cannot exceed maximum price.");
  }
  return patch;
}

export function newProjectPayload(edits) {
  const changes = projectChanges({}, edits);
  if (!changes.name) throw Error("Enter a project name.");
  return { status: "Review", ...changes };
}
