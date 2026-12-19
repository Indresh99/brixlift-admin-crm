export function projectSummary(data) {
  return [data.developer?.name, data.location?.locality?.name, data.location?.city?.name,
    data.status, data.configurations, data.price?.display].filter(Boolean).join(" · ");
}

export async function importProject(api, id, wait) {
  if (!/^\d+$/.test(String(id))) throw new Error("Missing Magicbricks project ID.");
  let job = await api.importProject(String(id));
  while (job.state === "COPYING") {
    await wait();
    job = await api.importStatus(job.jobId);
  }
  if (job.state !== "SAVED") throw new Error(job.message || "Import failed.");
  return job.projectId;
}
